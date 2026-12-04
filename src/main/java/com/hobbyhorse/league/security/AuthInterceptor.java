package com.hobbyhorse.league.security;

import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.HandlerInterceptor;

import com.hobbyhorse.league.model.User;
import com.hobbyhorse.league.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String CURRENT_USER = "currentUser";
    public static final String SESSION_TOKEN = "sessionToken";
    public static final String CSRF_HEADER = "X-CSRF-Token";

    private static final Set<String> READ_METHODS = Set.of("GET", "HEAD", "OPTIONS");
    private static final Set<String> PUBLIC_PATHS =
            Set.of("/auth/register", "/auth/login", "/auth/session", "/auth/logout");

    private final AuthService authService;
    private final SessionCookies sessionCookies;

    public AuthInterceptor(AuthService authService, SessionCookies sessionCookies) {
        this.authService = authService;
        this.sessionCookies = sessionCookies;
    }

    @Override
    public boolean preHandle(HttpServletRequest request,
                             HttpServletResponse response,
                             Object handler) {
        User user = null;
        boolean viaCookie = false;

        String header = request.getHeader("Authorization");
        if (header != null) {
            user = authService.authenticate(header);
        } else {
            String sessionToken = sessionCookies.read(request);
            if (sessionToken != null) {
                user = authService.authenticateSession(sessionToken);
                if (user != null) {
                    viaCookie = true;
                    request.setAttribute(SESSION_TOKEN, sessionToken);
                }
            }
        }
        if (user != null) {
            request.setAttribute(CURRENT_USER, user);
        }

        boolean readOnly = READ_METHODS.contains(request.getMethod());
        boolean publicPath = PUBLIC_PATHS.contains(request.getRequestURI());

        if (user == null && !readOnly && !publicPath) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Требуется вход");
        }

        // CSRF страшен только там, где браузер сам прикладывает учётные данные, то есть для cookie
        if (viaCookie && !readOnly && !publicPath) {
            String provided = request.getHeader(CSRF_HEADER);
            String sessionToken = (String) request.getAttribute(SESSION_TOKEN);
            if (!sessionCookies.csrfMatches(sessionToken, provided)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Недействительный CSRF-токен");
            }
        }
        return true;
    }
}