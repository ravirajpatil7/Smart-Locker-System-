package com.smartlocker.security;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartlocker.model.enums.UserRole;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Self-contained HS256 JWT token service using standard JDK cryptography.
 */
@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final String HMAC_ALG = "HmacSHA256";
    private static final Base64.Encoder URL_ENC = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DEC = Base64.getUrlDecoder();

    private final byte[] secretBytes;
    private final long expirationSeconds;
    private final ObjectMapper objectMapper;

    public JwtService(
            @Value("${app.jwt.secret:}") String configuredSecret,
            @Value("${app.jwt.expiration-minutes:720}") long expirationMinutes,
            ObjectMapper objectMapper
    ) {
        this.objectMapper = objectMapper;
        this.expirationSeconds = expirationMinutes * 60L;

        if (configuredSecret != null && configuredSecret.trim().length() >= 32) {
            this.secretBytes = configuredSecret.trim().getBytes(StandardCharsets.UTF_8);
        } else {
            byte[] random = new byte[32];
            new SecureRandom().nextBytes(random);
            this.secretBytes = random;
            log.warn("APP_JWT_SECRET not configured (or < 32 chars). Generated an ephemeral key for this session.");
        }
    }

    public String generateToken(UserPrincipal principal) {
        try {
            long now = Instant.now().getEpochSecond();
            Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("sub", principal.userId());
            payload.put("email", principal.email());
            payload.put("role", principal.role().name());
            payload.put("iat", now);
            payload.put("exp", now + expirationSeconds);

            String encodedHeader = URL_ENC.encodeToString(objectMapper.writeValueAsBytes(header));
            String encodedPayload = URL_ENC.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = encodedHeader + "." + encodedPayload;
            String signature = sign(signingInput);
            return signingInput + "." + signature;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign JWT token", ex);
        }
    }

    public Optional<UserPrincipal> parseToken(String token) {
        try {
            String[] parts = token.split("\\.");
            if (parts.length != 3) {
                return Optional.empty();
            }
            String signingInput = parts[0] + "." + parts[1];
            String expectedSig = sign(signingInput);
            if (!MessageDigest.isEqual(
                    expectedSig.getBytes(StandardCharsets.UTF_8),
                    parts[2].getBytes(StandardCharsets.UTF_8))) {
                return Optional.empty();
            }

            byte[] payloadBytes = URL_DEC.decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
            Number exp = (Number) claims.get("exp");
            if (exp == null || Instant.now().getEpochSecond() > exp.longValue()) {
                return Optional.empty();
            }

            String userId = (String) claims.get("sub");
            String email = (String) claims.get("email");
            String roleStr = (String) claims.get("role");
            if (userId == null || email == null || roleStr == null) {
                return Optional.empty();
            }
            return Optional.of(new UserPrincipal(userId, email, UserRole.valueOf(roleStr)));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance(HMAC_ALG);
        mac.init(new SecretKeySpec(secretBytes, HMAC_ALG));
        byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        return URL_ENC.encodeToString(sig);
    }
}
