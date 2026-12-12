package com.api.controller;

import com.api.dto.request.UpsertEnvVariableRequest;
import com.api.dto.response.EnvVariableResponse;
import com.api.service.EnvVariableService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/applications/{applicationId}/env")
public class EnvVariableController {

    private final EnvVariableService envVariableService;

    public EnvVariableController(EnvVariableService envVariableService) {
        this.envVariableService = envVariableService;
    }

    @GetMapping
    public ResponseEntity<List<EnvVariableResponse>> listVariables(
            Authentication authentication,
            @PathVariable Long applicationId
    ) {
        Long userId = extractUserId(authentication);
        return ResponseEntity.ok(envVariableService.listMaskedVariables(userId, applicationId));
    }

    @PostMapping
    public ResponseEntity<EnvVariableResponse> createOrUpsertVariable(
            Authentication authentication,
            @PathVariable Long applicationId,
            @Valid @RequestBody UpsertEnvVariableRequest request
    ) {
        Long userId = extractUserId(authentication);
        EnvVariableResponse saved = envVariableService.upsertVariable(userId, applicationId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{envId}")
    public ResponseEntity<EnvVariableResponse> updateVariable(
            Authentication authentication,
            @PathVariable Long applicationId,
            @PathVariable Long envId,
            @Valid @RequestBody UpsertEnvVariableRequest request
    ) {
        Long userId = extractUserId(authentication);
        return ResponseEntity.ok(envVariableService.updateVariable(userId, applicationId, envId, request));
    }

    @DeleteMapping("/{envId}")
    public ResponseEntity<Void> deleteVariable(
            Authentication authentication,
            @PathVariable Long applicationId,
            @PathVariable Long envId
    ) {
        Long userId = extractUserId(authentication);
        envVariableService.deleteVariable(userId, applicationId, envId);
        return ResponseEntity.noContent().build();
    }

    private Long extractUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            throw new IllegalStateException("Missing authenticated principal");
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof Long id) {
            return id;
        }
        if (principal instanceof Number number) {
            return number.longValue();
        }
        return Long.valueOf(principal.toString());
    }
}
