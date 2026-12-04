# Favo Android (`apps/android`)

Módulo nativo Kotlin (`favo-core`) para o app Android do **Favo**, alinhado ao contrato canônico [`contracts/openapi.yaml`](../../contracts/openapi.yaml).

- **Toolchain:** Kotlin 2.1 / JDK 21 + `kotlinx.serialization`.
- **Mapas:** renderização nativa com **Google Maps SDK** + atalhos universais para Google Maps, Waze e Apple Maps (`FavoMapNavigation`).
- **Push:** Firebase Cloud Messaging (FCM — gratuito e independente do restante do Firebase).
- **Como abrir:** importar `apps/android/` no Android Studio / Gradle.
