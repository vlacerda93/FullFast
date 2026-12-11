package com.api.dto.request;

import jakarta.validation.constraints.NotBlank;

public record ImportGitHubRepoRequest(
        @NotBlank(message = "fullName is required")
        String fullName,
        String appName,
        String branch
) {}