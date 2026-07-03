package com.claw.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

@Slf4j
@Service
public class VoiceService {

    @Value("${glm.api-key:}")
    private String apiKey;

    @Value("${glm.audio-url:https://open.bigmodel.cn/api/paas/v4/audio/transcriptions}")
    private String audioUrl;

    @Value("${glm.audio-model:glm-asr-2512}")
    private String audioModel;

    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate;

    public VoiceService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10000);
        factory.setReadTimeout(60000);
        this.restTemplate = new RestTemplate(factory);
    }

    public String transcribe(MultipartFile audio) throws IOException {
        // 输入验证
        validateAudioFile(audio);

        if (apiKey == null || apiKey.isEmpty()) {
            throw new IllegalStateException("GLM API Key 未配置");
        }

        // 智谱音频转写接口只接受 WAV 格式，浏览器录音为 WebM，需要转换
        byte[] audioBytes = audio.getBytes();
        String filename = audio.getOriginalFilename();
        String contentType = audio.getContentType();
        String baseType = contentType != null && contentType.contains(";")
            ? contentType.substring(0, contentType.indexOf(";")).trim() : contentType;

        if ("audio/webm".equals(baseType)) {
            log.info("Converting WebM to WAV for GLM API...");
            audioBytes = convertWebmToWav(audioBytes);
            filename = "audio.wav";
            baseType = "audio/wav";
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        headers.setBearerAuth(apiKey);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        final byte[] finalBytes = audioBytes;
        final String finalFilename = filename != null ? filename : "audio.wav";
        body.add("file", new org.springframework.core.io.ByteArrayResource(finalBytes) {
            @Override
            public String getFilename() {
                return finalFilename;
            }
        });
        body.add("model", audioModel);

        log.info("Sending audio to GLM API: model={}, audioUrl={}, audioSize={} bytes", audioModel, audioUrl, audioBytes.length);
        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        ResponseEntity<String> response = restTemplate.exchange(
                audioUrl, HttpMethod.POST, requestEntity, String.class);

        String responseBody = response.getBody();
        log.info("GLM API raw response (status={}): {}", response.getStatusCodeValue(), responseBody);

        JsonNode root = objectMapper.readTree(responseBody);
        log.info("GLM API parsed JSON keys: {}", root.fieldNames().hasNext() ? rootNodeKeys(root) : "EMPTY");

        // Standard transcription format: {text: "..."}
        String text = root.path("text").asText("");
        log.info("Extracted text field: '{}'", text);
        // Fallback: {result: {text: "..."}}
        if (text.isEmpty()) {
            text = root.path("result").path("text").asText("");
            if (!text.isEmpty()) log.info("Extracted from result.text: '{}'", text);
        }
        // glm-4v returns chat completion format: {choices: [{message: {content: "..."}}]}
        if (text.isEmpty()) {
            text = root.path("choices").path(0).path("message").path("content").asText("");
            if (!text.isEmpty()) log.info("Extracted from choices[0].message.content: '{}'", text);
        }
        log.info("Final transcription: '{}'", text);
        return text;
    }

    private String rootNodeKeys(JsonNode node) {
        StringBuilder sb = new StringBuilder();
        node.fieldNames().forEachRemaining(name -> {
            if (sb.length() > 0) sb.append(", ");
            sb.append(name);
        });
        return sb.toString();
    }

    /**
     * 使用 ffmpeg 将 WebM 音频转换为 WAV 格式（16kHz 单声道 PCM）
     */
    private byte[] convertWebmToWav(byte[] webmBytes) throws IOException {
        Path inputFile = Files.createTempFile("voice_input_", ".webm");
        Path outputFile = Files.createTempFile("voice_output_", ".wav");
        try {
            Files.write(inputFile, webmBytes);

            ProcessBuilder pb = new ProcessBuilder(
                "ffmpeg", "-y", "-i", inputFile.toString(),
                "-ar", "16000", "-ac", "1", "-sample_fmt", "s16",
                outputFile.toString()
            );
            pb.redirectErrorStream(true);
            Process process = pb.start();
            String ffmpegOutput = new String(process.getInputStream().readAllBytes());
            int exitCode;
            try {
                exitCode = process.waitFor();
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IOException("ffmpeg conversion was interrupted", e);
            }

            if (exitCode != 0) {
                log.error("ffmpeg conversion failed (exit {}): {}", exitCode, ffmpegOutput);
                throw new IOException("WebM to WAV conversion failed: " + ffmpegOutput);
            }

            byte[] wavBytes = Files.readAllBytes(outputFile);
            log.info("WebM ({} bytes) converted to WAV ({} bytes)", webmBytes.length, wavBytes.length);
            return wavBytes;
        } finally {
            Files.deleteIfExists(inputFile);
            Files.deleteIfExists(outputFile);
        }
    }

    private void validateAudioFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("音频文件不能为空");
        }

        // 检查文件大小（限制为10MB）
        long maxSize = 10 * 1024 * 1024; // 10MB
        if (file.getSize() > maxSize) {
            throw new IllegalArgumentException("音频文件大小不能超过10MB");
        }

        // 检查文件类型（Content-Type头，可被伪造，需配合magic bytes验证）
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("audio/")) {
            throw new IllegalArgumentException("只支持音频文件");
        }

        // 去掉 codec 参数（如 "audio/webm;codecs=opus" → "audio/webm"）
        String baseType = contentType.contains(";") ? contentType.substring(0, contentType.indexOf(";")).trim() : contentType.trim();

        // 检查支持的音频格式
        String[] supportedTypes = {"audio/webm", "audio/wav", "audio/mp3", "audio/mpeg", "audio/ogg", "audio/flac"};
        boolean supported = false;
        for (String type : supportedTypes) {
            if (baseType.equals(type)) {
                supported = true;
                break;
            }
        }
        if (!supported) {
            throw new IllegalArgumentException("不支持的音频格式，支持：webm, wav, mp3, ogg, flac");
        }

        // 通过文件magic bytes验证实际文件类型（仅记录日志，不阻断请求）
        // 浏览器的 MediaRecorder 产生的音频文件头部可能因版本不同而略有差异
        try {
            byte[] header = file.getBytes();
            if (header.length < 4) {
                throw new IllegalArgumentException("文件内容不完整");
            }
            if (!isValidAudioMagicBytes(header)) {
                log.warn("Audio magic bytes mismatch for content-type={}, but proceeding anyway. First 4 bytes: {} {} {} {}",
                    baseType,
                    String.format("%02X", header[0]),
                    String.format("%02X", header[1]),
                    String.format("%02X", header[2]),
                    String.format("%02X", header[3]));
            }
        } catch (IOException e) {
            throw new IllegalArgumentException("读取文件内容失败", e);
        }
    }

    private boolean isValidAudioMagicBytes(byte[] header) {
        // RIFF....WAVE (WAV)
        if (header.length >= 12 && header[0] == 0x52 && header[1] == 0x49 && header[2] == 0x46 && header[3] == 0x46
                && header[8] == 0x57 && header[9] == 0x41 && header[10] == 0x56 && header[11] == 0x45) {
            return true;
        }
        // ID3 (MP3 with ID3 tag)
        if (header.length >= 3 && header[0] == 0x49 && header[1] == 0x44 && header[2] == 0x33) {
            return true;
        }
        // MPEG sync word (MP3 without ID3)
        if (header.length >= 2 && header[0] == (byte) 0xFF && (header[1] & 0xE0) == 0xE0) {
            return true;
        }
        // OGG
        if (header.length >= 4 && header[0] == 0x4F && header[1] == 0x67 && header[2] == 0x67 && header[3] == 0x53) {
            return true;
        }
        // FLAC
        if (header.length >= 4 && header[0] == 0x66 && header[1] == 0x4C && header[2] == 0x61 && header[3] == 0x43) {
            return true;
        }
        // WebM (EBML header)
        if (header.length >= 4 && header[0] == 0x1A && header[1] == 0x45 && header[2] == 0xDF && header[3] == 0xA3) {
            return true;
        }
        // 如果文件太短或无法识别，不阻断（依赖Content-Type）
        return header.length < 16;
    }
}
