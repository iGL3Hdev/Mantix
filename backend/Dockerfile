# Etapa 1: compilar con Maven y JDK 21.
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Primero solo el pom: mientras no cambie, Docker reutiliza las dependencias descargadas.
COPY pom.xml .
RUN mvn -B -q dependency:go-offline

COPY src ./src
# Los tests se ejecutan aparte (en el IDE o en CI); aquí solo se empaqueta.
RUN mvn -B -q package -DskipTests

# Etapa 2: imagen final, con solo el JRE y el jar.
FROM eclipse-temurin:21-jre
WORKDIR /app

# No se ejecuta como root.
RUN useradd --system --uid 1001 mantix
USER mantix

COPY --from=build /app/target/mantix-backend-*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
