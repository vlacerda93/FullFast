package com.api.controller;

import com.api.dto.response.GitHubRepoResponse;
import com.api.dto.response.ImportedRepoResponse;
import com.api.dto.request.ImportGitHubRepoRequest;
import com.api.service.GitHubRepositoryService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/github/repos")
public class GitHubRepositoryController {

    private final GitHubRepositoryService gitHubRepositoryService;

    public GitHubRepositoryController(GitHubRepositoryService gitHubRepositoryService) {
        this.gitHubRepositoryService = gitHubRepositoryService;
    }

    @GetMapping
    public ResponseEntity<List<GitHubRepoResponse>> listRepositories(Authentication authentication) {
        Long userId = extractUserId(authentication);
        return ResponseEntity.ok(gitHubRepositoryService.listRepositories(userId));
    }

    @PostMapping("/import")
    public ResponseEntity<ImportedRepoResponse> importRepository(
            Authentication authentication,
            @Valid @RequestBody ImportGitHubRepoRequest request
    ) {
        Long userId = extractUserId(authentication);
        ImportedRepoResponse imported = gitHubRepositoryService.importRepository(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(imported);
    }

    private Long extractUserId(Authentication authentication) {
        if (authentication == null || authentication.getPrincipal() == null) {
            throw new IllegalStateException("Missing authenticated principal");
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof Long userId) {
            return userId;
        }
        if (principal instanceof Number number) {
            return number.longValue();
        }
        return Long.valueOf(principal.toString());
    }
}