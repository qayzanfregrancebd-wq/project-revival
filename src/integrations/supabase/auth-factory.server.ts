export type AuthenticatedRequest = {
  userId: string;
  claims: Record<string, unknown>;
  accessToken: string;
};

// No cookie sign-in: the server checks the Supabase token sent with the request.
export async function authenticateRequest(_request: Request): Promise<AuthenticatedRequest | null> {
  return null;
}
