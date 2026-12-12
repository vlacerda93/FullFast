package com.api.controller;


import com.api.dto.response.AuthResponse;
import com.api.dto.response.UserSummaryResponse;
import com.api.dto.request.GitHubLoginRequest;
import com.api.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/github")
    public ResponseEntity<AuthResponse> loginWithGitHub(@Valid @RequestBody GitHubLoginRequest request) {
        AuthResponse response = authService.authenticateWithGitHub(request.code());
        return ResponseEntity.ok(response);
    }

    @GetMapping("/me")
    public ResponseEntity<UserSummaryResponse> getMe(Authentication authentication) {
        Long userId = (Long) authentication.getPrincipal();
        return ResponseEntity.ok(authService.getCurrentUser(userId));
    }
}
