# Entrar a la música

Simulador por rondas (trimestres) de una persona real que intenta vivir de la música. El diseño está en `DISENO.md`.

Requiere Node 23.6 o superior (se ejecuta TypeScript sin compilar).

```bash
npm install
npm test              # un test por regla
npm run motor         # jugar en la consola (primero se define la persona)
npm run motor -- --nueva
npm run sim           # simulador de balance (Montecarlo)
npm run tipos         # revisión de tipos
```

- `config/`: reglas (`reglas.json`, validado con zod) y perfiles de persona.
- `motor/`: funciones puras sin DOM, red ni reloj. Azar con semilla; cada tirada y cada cambio quedan registrados con su causa.
- `datos/`: contenido ficticio (situaciones, recuperación, apoyo). Los datos reales irán aparte (H2).
- `sim/`: miles de partidas con distintas políticas para calibrar.
- `consola/`: interfaz de texto; también lee órdenes por la entrada estándar.
- `partidas/`: semilla y jugadas de cada partida (no se versiona).
