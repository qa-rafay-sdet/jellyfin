import type { APIRequestContext, APIResponse } from '@playwright/test';
import { AuthResultSchema, type User } from './schemas';

// A thin wrapper over the Jellyfin REST API. Methods return the raw response,
// so tests can check status codes, including error cases.
export class JellyfinApi {
  constructor(
    private readonly request: APIRequestContext,
    // Jellyfin tracks sessions per device, so each client gets its own ID.
    private readonly deviceId: string,
    private readonly token?: string,
  ) {}

  // Logs in and returns a client that sends the new token. Throws if login fails.
  static async loginAs(
    request: APIRequestContext,
    deviceId: string,
    username: string,
    password: string,
  ): Promise<{ api: JellyfinApi; user: User }> {
    const response = await new JellyfinApi(request, deviceId).login(username, password);
    if (!response.ok()) {
      throw new Error(`Login as ${username} failed with ${response.status()}`);
    }
    const body = AuthResultSchema.parse(await response.json());
    return { api: new JellyfinApi(request, deviceId, body.AccessToken), user: body.User };
  }

  withToken(token: string): JellyfinApi {
    return new JellyfinApi(this.request, this.deviceId, token);
  }

  private get headers() {
    let auth = `MediaBrowser Client="jellyfin-automation", Device="playwright", DeviceId="${this.deviceId}", Version="1.0.0"`;
    if (this.token) auth += `, Token="${this.token}"`;
    return { Authorization: auth };
  }

  login(username: string, password: string): Promise<APIResponse> {
    return this.request.post('/Users/AuthenticateByName', {
      headers: this.headers,
      data: { Username: username, Pw: password },
    });
  }

  me(): Promise<APIResponse> {
    return this.request.get('/Users/Me', { headers: this.headers });
  }

  users(): Promise<APIResponse> {
    return this.request.get('/Users', { headers: this.headers });
  }

  user(id: string): Promise<APIResponse> {
    return this.request.get(`/Users/${id}`, { headers: this.headers });
  }

  createUser(name: string, password: string): Promise<APIResponse> {
    return this.request.post('/Users/New', {
      headers: this.headers,
      data: { Name: name, Password: password },
    });
  }

  deleteUser(id: string): Promise<APIResponse> {
    return this.request.delete(`/Users/${id}`, { headers: this.headers });
  }

  movies(userId: string, searchTerm?: string): Promise<APIResponse> {
    const params: Record<string, string | boolean> = {
      userId,
      Recursive: true,
      IncludeItemTypes: 'Movie',
      SortBy: 'SortName',
      Fields: 'ProductionYear',
    };
    if (searchTerm) params.searchTerm = searchTerm;
    return this.request.get('/Items', { headers: this.headers, params });
  }

  item(id: string, userId: string): Promise<APIResponse> {
    return this.request.get(`/Items/${id}`, { headers: this.headers, params: { userId } });
  }
}
