import Foundation

/// Cliente HTTP base para consumir a API Favo (OpenAPI 3.1) via URLSession nativo.
public actor FavoAPIClient {
    private let baseURL: URL
    private let session: URLSession
    private var bearerToken: String?

    public init(baseURL: URL, session: URLSession = .shared) {
        self.baseURL = baseURL
        self.session = session
    }

    public func setBearerToken(_ token: String?) {
        self.bearerToken = token
    }

    public func fetchMe() async throws -> UserProfile {
        let url = baseURL.appendingPathComponent("v1/me")
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let token = bearerToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode) else {
            throw URLError(.userAuthenticationRequired)
        }
        return try JSONDecoder().decode(UserProfile.self, from: data)
    }
}
