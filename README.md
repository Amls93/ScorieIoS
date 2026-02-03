# WebApp iOS (Capacitor)

Wrapper iOS per la webapp LF ResaMn. Gli asset sono copiati in locale per il caricamento offline dell'interfaccia; le chiamate API richiedono connettivita.

## Setup rapido
1. Modifica `WebAppIoS/web/config.js` e imposta `defaultApiBaseUrl` al tuo backend (IP interno o dominio).
2. In `WebAppIoS`, installa dipendenze e sincronizza iOS:
   - `npm install`
   - `npx cap sync ios`
3. Apri il progetto in Xcode:
   - `npx cap open ios`

## Configurazione API
`web/config.js` contiene i parametri di runtime:
- `defaultApiBaseUrl`: URL base del backend (es. `http://192.168.1.50:8000`).
- `defaultSafeRecall`: valore mostrato nella UI.

Puoi anche sovrascrivere al volo via LocalStorage:
- `api_base_url`
- `safe_recall`

## Offline
- L'interfaccia si carica offline perche gli asset sono locali.
- Le funzioni di classificazione e Monte Carlo richiedono il server; se offline viene mostrato un avviso.

## ATS (HTTP interno)
Per distribuzione interna con HTTP, `Info.plist` ha `NSAllowsArbitraryLoads` attivo. Se passi a HTTPS, puoi rimuoverlo e restringere le eccezioni.

## Note
- Nessuna modifica all'app originale: la build iOS usa la copia in `WebAppIoS/web`.
