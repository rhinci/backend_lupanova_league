package com.hobbyhorse.league.security;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Duration;
import java.util.Base64;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

@Component
public class SessionCookies {

    public static final String COOKIE_NAME = "session";
    private static final String HMAC = "HmacSHA256";

    private final SecretKeySpec csrfKey;
    private final long ttlMinutes;
    private final boolean secure;

    public SessionCookies(@Value("${app.jwt.secret}") String secret,
                          @Value("${app.jwt.ttl-minutes}") long ttlMinutes,
                          @Value("${app.cookie.secure}") boolean secure) {
        this.csrfKey = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC);
        this.ttlMinutes = ttlMinutes;
        this.secure = secure;
    }

    public ResponseCookie create(String sessionToken) {
        return ResponseCookie.from(COOKIE_NAME, sessionToken)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Strict")
                .path("/")
                .maxAge(Duration.ofMinutes(ttlMinutes))
                .build();
    }

    public ResponseCookie clear() {
        return ResponseCookie.from(COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite("Strict")
                .path("/")
                .maxAge(Duration.ZERO)
                .build();
    }

    public String read(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    /** CSRF-токен: HMAC от сессии с секретом сервера. Хранить на сервере не нужно. */
    public String csrfToken(String sessionToken) {
        try {
            Mac mac = Mac.getInstance(HMAC);
            mac.init(csrfKey);
            byte[] hash = mac.doFinal(("csrf:" + sessionToken).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    public boolean csrfMatches(String sessionToken, String provided) {
        if (provided == null) {
            return false;
        }
        return MessageDigest.isEqual(
                csrfToken(sessionToken).getBytes(StandardCharsets.UTF_8),
                provided.getBytes(StandardCharsets.UTF_8));
    }
}