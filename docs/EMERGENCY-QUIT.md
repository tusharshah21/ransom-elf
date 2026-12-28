# Emergency QUIT

Use this when VAULT's page does not answer, or VAULT has reached its spend limit. It uses only the Fly tool. It destroys V, so the photo can never be opened. PowerShell:

**1. See what is wrong.**
```powershell
fly sprites info -o your-org -s ransom-vault
```

**2. Only if it says `stopped (spend limit)`:** Fly refuses every command until the limit is higher than this month's usage. Raise it by a dollar.
```powershell
fly sprites spend-limit set -o your-org ransom-vault 2
```

**3. Destroy V.** This works even if VAULT's own program is broken.
```powershell
fly sprites exec -o your-org -s ransom-vault -- sh /home/sprite/app/vault/emergency-quit.sh
```
It must print `V is gone`.

**4. Let VAULT write the ending to Box.**
```powershell
fly sprites services restart -o your-org ransom-vault owner
```
Then open VAULT's page. If it says "One step left", keep it open.

**5. Delete old checkpoints, which can hold an old V.**
```powershell
fly sprites checkpoint list -o your-org -s ransom-vault --include-auto
fly sprites checkpoint delete -o your-org -s ransom-vault <id>
```

**If nothing works,** delete VAULT with everything on it, checkpoints included. The locked file in Box can then never be opened.
```powershell
fly sprites destroy -o your-org ransom-vault
```

Last, ask your witness to delete the message with the link, and delete the locked file in Box yourself.
