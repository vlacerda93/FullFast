package com.api.dto.reponse;

import java.time.Instant;

public record ImportedRepoResponse(
        Long id,
        String name,
        String repoFullName,
        String repoUrl,
        String branch,
        Instant importedAt
) {}
