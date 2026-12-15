package com.hobbyhorse.league.controller;

import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.hobbyhorse.league.dto.LoginRequest;
import com.hobbyhorse.league.dto.RegisterRequest;
import com.hobbyhorse.league.dto.UserResponse;
import com.hobbyhorse.league.model.User;
import com.hobbyhorse.league.security.AuthInterceptor;
import com.hobbyhorse.league.security.SessionCookies;
import com.hobbyhorse.league.service.AuthService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthService authService;
    private final SessionCookies sessionCookies;

    public AuthController(AuthService authService, SessionCookies sessionCookies) {
        this.authService = authService;
        this.sessionCookies = sessionCookies;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request) {
        return UserResponse.from(authService.register(request.username(), request.password()));
    }

    @PostMapping("/login")
    public Map<String, String> login(@Valid @RequestBody LoginRequest request) {
        String token = authService.login(request.username(), request.password());
        return Map.of("access_token", token);
    }

    @PostMapping("/session")
    public Map<String, String> createSession(@Valid @RequestBody LoginRequest request,
                                             HttpServletResponse response) {
        String token = authService.login(request.username(), request.password());
        response.addHeader(HttpHeaders.SET_COOKIE, sessionCookies.create(token).toString());
        return Map.of("csrf_token", sessionCookies.csrfToken(token));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, sessionCookies.clear().toString());
    }

    @GetMapping("/csrf")
    public Map<String, String> csrf(HttpServletRequest request) {
        String sessionToken = (String) request.getAttribute(AuthInterceptor.SESSION_TOKEN);
        if (sessionToken == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Требуется вход");
        }
        return Map.of("csrf_token", sessionCookies.csrfToken(sessionToken));
    }

    @GetMapping("/me")
    public UserResponse me(HttpServletRequest request) {
        User user = (User) request.getAttribute(AuthInterceptor.CURRENT_USER);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Требуется вход");
        }
        return UserResponse.from(user);
    }
}