# Pipeline iOS (Capacitor Appflow)

Questa guida prepara la build iOS in cloud con Capacitor Appflow e distribuzione interna via TestFlight.

## Prerequisiti
- Account Apple Developer attivo.
- Appflow connesso al repo GitHub.

## Passi in Appflow
1. Crea una nuova app Appflow collegata al repo GitHub.
2. Imposta la cartella dell'app su `WebAppIoS`.
3. Web build:
   - Comando: `npm run build`
   - Directory di output: `web`
4. Native build iOS:
   - Abilita iOS builds.
   - Carica certificato iOS + provisioning profile.
   - Collega App Store Connect con API Key.
5. Distribuzione:
   - Abilita la distribuzione TestFlight.

## Variabili consigliate
- `API_BASE_URL`: usa questo valore in `web/config.js` come default.

## Note
- La UI e' offline-first (asset locali).
- Le API richiedono connessione e un endpoint raggiungibile.
