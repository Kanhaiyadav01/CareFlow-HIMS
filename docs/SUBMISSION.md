# Submission checklist

1. Create an empty GitHub repository under the intended account, using the visibility requested by the hiring contact. For a private repository, grant reviewer access. Copy its HTTPS URL and run the following in the project directory.

```powershell
$repo = Read-Host "Empty GitHub repository HTTPS URL"
git remote add origin $repo
git push -u origin main
```

2. Verify the link and the walkthrough at `<repository URL>/blob/main/docs/WALKTHROUGH.md` using a reviewer account or a signed-out browser for public repositories.
3. Replace the bracketed details below and send to the recruiter who issued the assignment. The listed deadline was 17 December 2026 at 6 PM IST. Confirm late submission arrangements with the hiring contact.

## Draft message

**Subject** — HIMS 48-Hour Assignment Submission – [Candidate Full Name]

Hello,

I’m submitting CareFlow HIMS for the CodeShape full-stack evaluation. The demo contains fictional data. The Admin account supports the full patient journey.

- Candidate — [Candidate Full Name]
- Contact — [Contact number]
- GitHub — [Repository URL]
- Live app — https://careflow-hims-48h-7cd2.vercel.app
- REST API — https://careflow-hims-48h-7cd2.vercel.app/api
- Health check — https://careflow-hims-48h-7cd2.vercel.app/api/health
- Walkthrough — [Repository URL]/blob/main/docs/WALKTHROUGH.md
- API documentation — [Repository URL]/blob/main/docs/API.md

Use admin@careflow.test, reception@careflow.test or doctor@careflow.test with the shared demo password `CareDemo!48`. The sign-in screen can also fill these details. The README includes setup, seed instructions and AI assistance disclosure.

Regards,
[Candidate Full Name]
