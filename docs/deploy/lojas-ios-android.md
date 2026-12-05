# Runbook de Distribuição Mobile — iOS (TestFlight / App Store) e Android (Google Play) (`#19`)

Os clientes nativos compartilham o contrato `contracts/openapi.yaml` através dos pacotes `apps/ios/Sources/FavoKit` (Swift) e `apps/android/src/main/kotlin/com/igorbeduin/favo/core` (Kotlin), com suporte completo às versões v0/v1/v2 (autenticação, amigos, grupos, encontros, mapas/deep links, votação, atas/notas, módulos, autocomplete externo, mesclagem e cache/timeouts HTTP).

## 1. iOS — TestFlight e App Store (Swift + MapKit)

### Pré-requisitos
- Conta **Apple Developer Program** ativa e macOS com Xcode 16+.
- `Bundle Identifier` definido (sugestão: `com.igorbeduin.favo`).
- Certificado de push **APNs (.p8)** configurado no backend quando notificações push forem ativadas.

### Passos de empacotamento
1. Crie o target de app SwiftUI no Xcode importando o pacote local `apps/ios` (`FavoKit`).
2. Configure **MapKit** para mapas nativos e `LSApplicationQueriesSchemes` no `Info.plist` (`comgooglemaps`, `waze`) para os deep links gerados em `NavigationLinks`.
3. Habilite a capability **Sign in with Apple** (obrigatória na App Store caso exista login social via Google).
4. Configure a URL base de produção (`https://api.favo.igorbeduin.com`) no `xcconfig` de Release.
5. Preencha o formulário **App Privacy** no App Store Connect:
   - Dados vinculados à conta: e-mail, nome/handle, conteúdo do usuário (mensagens, fotos de capa, notas).
   - Localização aproximada/exata apenas quando o usuário busca lugares no mapa; endereços de casas privadas nunca são compartilhados com terceiros.
6. Valide em dispositivo físico (Dark Mode, Dynamic Type, VoiceOver, abertura rápida) e suba o build via Xcode Organizer / `xcodebuild` para **TestFlight** interno antes da submissão pública.

## 2. Android — Google Play (Kotlin + Google Maps SDK)

### Pré-requisitos
- Conta **Google Play Console** ativa.
- `applicationId` definido (sugestão: `com.igorbeduin.favo`).
- Projeto Google Cloud com **Maps SDK for Android** (chave restrita por package name + SHA-1 do keystore de release) e **Firebase Cloud Messaging (FCM)** para push.

### Passos de empacotamento
1. Integre o módulo `apps/android` (`favo-core`) no módulo de aplicativo Jetpack Compose.
2. Armazene a keystore de assinatura fora do Git (gerenciada pelo **Play App Signing**).
3. Configure `BuildConfig.API_BASE_URL` apontando para `https://api.favo.igorbeduin.com` no variant `release`, com R8/ProGuard habilitado mantendo as classes `@Serializable` de `com.igorbeduin.favo.core`.
4. Gere o bundle assinado `./gradlew bundleRelease` (`.aab`).
5. Preencha a seção **Data Safety** (Segurança dos dados) no Play Console coerente com a privacidade do Favo (tráfego TLS, exclusão de conta/sessão, endereços privados restritos a membros).
6. Publique primeiro na faixa de **Teste fechado** (Closed Testing) com amigos reais do Favo antes de promover para Produção.
