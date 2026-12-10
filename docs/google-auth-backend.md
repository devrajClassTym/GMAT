# Google authentication backend handoff

The frontend now sends Google Identity Services credentials to:

```http
POST /auth/google
Content-Type: application/json

{
  "credential": "<Google ID token JWT>"
}
```

The frontend expects the endpoint to return an application token:

```json
{
  "success": true,
  "token": "<application JWT or session token>"
}
```

## Backend implementation steps

1. Create a Google Cloud project, configure the OAuth consent screen, and create a Web OAuth Client ID.

2. Add the frontend origins to the Google client configuration:

   ```text
   http://localhost:3000
   https://<production-frontend-domain>
   ```

3. Store the Google client ID and application token secret in backend environment variables. Never expose the Google client secret or application signing secret to the browser.

4. Implement `POST /auth/google`. Read the `credential` string from the JSON body. Reject missing, malformed, or oversized values.

5. Verify the ID token using a maintained Google OAuth/OpenID Connect library. Do not decode the JWT and trust its payload without signature verification.

6. During verification, require all of the following:

   - `aud` matches the Google Web Client ID for this environment.
   - `iss` is a valid Google issuer.
   - The token is not expired.
   - The token's `email_verified` claim is true.
   - The token signature and signing key are valid.

7. From the verified token, use:

   - `sub` as the stable Google account identifier.
   - `email` as the user's email.
   - `name` as the initial display name.
   - `picture` as the optional avatar URL.

   Never accept these identity fields as independent values from the frontend.

8. Find the local user by Google provider ID (`sub`). If no user exists, create one with Google as the authentication provider. Google sign-in acts as both registration and login, so a separate Google registration endpoint is not required.

9. Define the existing-account policy. If a local password account already exists with the same verified email, either explicitly link the Google identity or return a clear response asking the user to log in normally and link Google from account settings. Do not silently merge accounts without a deliberate security policy.

10. Issue the same application token used by `POST /auth/login`. The token must work with the existing frontend request:

    ```http
    Authorization: Bearer <token>
    ```

11. Ensure `GET /user/me` accepts the Bearer token and returns the authenticated user. Ensure all protected endpoints enforce authentication server-side.

12. Configure CORS for the exact frontend origins. Allow `POST`, `Content-Type`, and `Authorization`. Do not use `*` when authenticated requests are involved.

13. Return consistent errors, for example:

    ```json
    {
      "success": false,
      "message": "Google account could not be verified."
    }
    ```

14. Add rate limiting, structured logging without logging raw ID tokens, and HTTPS in staging and production.

## Suggested user fields

```text
id
name
email
password_hash nullable
google_id nullable unique
auth_provider
avatar_url nullable
email_verified
created_at
updated_at
```

Use a unique constraint for the Google provider ID. The frontend stores the returned application token in localStorage and sends it as a Bearer token. Keep the response compatible with the existing password login endpoint.
