# Stage 1 - Build and test
FROM eclipse-temurin:25-jdk AS builder

WORKDIR /app

ENV MAVEN_OPTS="-Xmx768m"

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./

RUN chmod +x mvnw

RUN --mount=type=cache,target=/root/.m2 \
    ./mvnw -B -ntp dependency:go-offline

COPY src/ src/

RUN --mount=type=cache,target=/root/.m2 \
    ./mvnw -B -ntp clean verify


# Stage 2 - Runtime
FROM eclipse-temurin:25-jre AS runtime

WORKDIR /app

RUN groupadd --system fullfast && \
    useradd --system --gid fullfast \
    --no-create-home fullfast

COPY --from=builder --chown=fullfast:fullfast \
    /app/target/api-0.0.1-SNAPSHOT.jar \
    /app/app.jar

USER fullfast

EXPOSE 8080

ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70.0", "-jar", "/app/app.jar"]
