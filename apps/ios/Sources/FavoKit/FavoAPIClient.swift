import Foundation

public enum FavoAPIError: Error, Equatable {
    case httpStatus(Int)
    case invalidURL
}

/// Cliente HTTP nativo iOS (Swift concurrency + URLSession) com paridade v1/v2, cache HTTP e timeout estrito.
public actor FavoAPIClient {
    private let baseURL: URL
    private let session: URLSession
    private var bearerToken: String?
    private let decoder = JSONDecoder()
    private let encoder = JSONEncoder()

    public static func makeDefaultSession() -> URLSession {
        let config = URLSessionConfiguration.default
        config.timeoutIntervalForRequest = 15
        config.timeoutIntervalForResource = 30
        config.waitsForConnectivity = true
        config.urlCache = URLCache(
            memoryCapacity: 10 * 1024 * 1024,
            diskCapacity: 50 * 1024 * 1024,
            diskPath: "favo_http_cache"
        )
        return URLSession(configuration: config)
    }

    public init(baseURL: URL, session: URLSession = FavoAPIClient.makeDefaultSession()) {
        self.baseURL = baseURL
        self.session = session
    }

    public func setBearerToken(_ token: String?) {
        self.bearerToken = token
    }

    private func send<T: Decodable>(
        method: String,
        path: String,
        body: Encodable? = nil
    ) async throws -> T {
        guard let url = URL(string: path, relativeTo: baseURL) else {
            throw FavoAPIError.invalidURL
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        request.setValue("gzip, deflate", forHTTPHeaderField: "Accept-Encoding")
        if let token = bearerToken {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try encoder.encode(AnyEncodable(body))
        }

        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw FavoAPIError.httpStatus(0)
        }
        guard (200..<300).contains(http.statusCode) else {
            throw FavoAPIError.httpStatus(http.statusCode)
        }
        return try decoder.decode(T.self, from: data)
    }

    public func login(email: String, password: String) async throws -> AuthResponse {
        struct Payload: Encodable { let email: String; let password: String }
        let res: AuthResponse = try await send(
            method: "POST",
            path: "/v1/auth/login",
            body: Payload(email: email, password: password)
        )
        self.bearerToken = res.token
        return res
    }

    public func fetchMe() async throws -> UserProfile {
        try await send(method: "GET", path: "/v1/me")
    }

    public func listFriends() async throws -> FriendListResponse {
        try await send(method: "GET", path: "/v1/friends")
    }

    public func listGroups() async throws -> [GroupSummary] {
        struct Wrapper: Decodable { let groups: [GroupSummary] }
        let res: Wrapper = try await send(method: "GET", path: "/v1/groups")
        return res.groups
    }

    public func listMeetups(groupId: UUID) async throws -> [MeetupItem] {
        struct Wrapper: Decodable { let meetups: [MeetupItem] }
        let res: Wrapper = try await send(method: "GET", path: "/v1/groups/\(groupId.uuidString.lowercased())/meetups")
        return res.meetups
    }

    public func listProposals(meetupId: UUID) async throws -> ProposalsResponse {
        try await send(method: "GET", path: "/v1/meetups/\(meetupId.uuidString.lowercased())/proposals")
    }

    public func listFrequentPlaces(groupId: UUID? = nil) async throws -> [FrequentPlaceItem] {
        struct Wrapper: Decodable { let places: [FrequentPlaceItem] }
        let path = groupId.map { "/v1/groups/\($0.uuidString.lowercased())/places/frequent" } ?? "/v1/places/frequent"
        let res: Wrapper = try await send(method: "GET", path: path)
        return res.places
    }

    public func listGroupHistory(groupId: UUID) async throws -> [GroupSessionHistoryItem] {
        struct Wrapper: Decodable { let sessions: [GroupSessionHistoryItem] }
        let res: Wrapper = try await send(method: "GET", path: "/v1/groups/\(groupId.uuidString.lowercased())/history")
        return res.sessions
    }

    public func fetchModulesCatalog() async throws -> [ModuleCatalogItem] {
        struct Wrapper: Decodable { let modules: [ModuleCatalogItem] }
        let res: Wrapper = try await send(method: "GET", path: "/v1/modules/catalog")
        return res.modules
    }

    public func updateGroupModules(groupId: UUID, enabledModules: [String]) async throws -> [String] {
        struct Payload: Encodable { let enabledModules: [String] }
        struct Response: Decodable { let enabledModules: [String] }
        let res: Response = try await send(
            method: "PATCH",
            path: "/v1/groups/\(groupId.uuidString.lowercased())/modules",
            body: Payload(enabledModules: enabledModules)
        )
        return res.enabledModules
    }

    public func fetchGroupStats(groupId: UUID) async throws -> ConsolidatedStatsSummary {
        struct Wrapper: Decodable { let stats: ConsolidatedStatsSummary }
        let res: Wrapper = try await send(method: "GET", path: "/v1/groups/\(groupId.uuidString.lowercased())/stats")
        return res.stats
    }

    public func searchExternalCatalog(source: String, query: String) async throws -> CatalogSearchResponse {
        let q = query.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed) ?? query
        return try await send(method: "GET", path: "/v1/catalog/search?source=\(source)&q=\(q)")
    }

    public func listMergeProposals() async throws -> [MergeProposalItem] {
        struct Wrapper: Decodable { let proposals: [MergeProposalItem] }
        let res: Wrapper = try await send(method: "GET", path: "/v1/groups/merge-proposals")
        return res.proposals
    }

    public func fetchGroupLineage(groupId: UUID) async throws -> GroupLineageResponse {
        try await send(method: "GET", path: "/v1/groups/\(groupId.uuidString.lowercased())/lineage")
    }
}

private struct AnyEncodable: Encodable {
    private let encodeClosure: (Encoder) throws -> Void
    init(_ value: Encodable) {
        self.encodeClosure = value.encode
    }
    func encode(to encoder: Encoder) throws {
        try encodeClosure(encoder)
    }
}
