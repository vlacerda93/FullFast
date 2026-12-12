package com.api.dto.response;

import com.api.entity.enums.ApplicationStatus;

import java.time.Instant;

public record ApplicationResponse(
        Long id,
        String name,
        String slug,
        String repoFullName,
        String branch,
        String workflowFile,
        int internalPort,
        int externalPort,
        ApplicationStatus status,
        Instant createdAt,
        Instant updatedAt
) {}
