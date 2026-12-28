# GestiónEquipos Front

Frontend en React y TypeScript para administrar equipos de comunicaciones, móviles, dependencias, accesorios, recibos e historial. Consume la API .NET de GestiónEquipos.

## Estado y pendientes

Ver [Estado del proyecto al 21/11/2026](docs/estado-proyecto.md): funcionalidades implementadas, diferencias con los contratos actuales del back, prioridades, verificaciones y guía de prueba manual.

La interfaz principal está desarrollada. Falta integrar las opciones de estado al completar recibos, registrar movimientos sin recibo y completar el circuito general de stock de accesorios, entre otros pendientes detallados allí.

## Ejecutar en desarrollo

Se necesitan Node.js compatible con Vite instalado (la versión actual de Vite admite `^20.19.0 || >=22.12.0`), npm y la API .NET ejecutándose.

En la primera preparación del proyecto, instalar dependencias con `npm ci`. Configurar `.env` a partir de `.env.example` ajustando `VITE_API_BASE_URL` a la URL real del backend; el valor del ejemplo no necesariamente coincide con Visual Studio.

```powershell
cd C:\Users\Usuario\source\repos\GestionEquipos-front
npm run dev -- --host localhost --port 3000 --strictPort
```

Abrir `http://localhost:3000/` y mantener la terminal abierta. El back debe admitir ese origen en CORS. Si el puerto está ocupado, verificar si ya hay una instancia del proyecto antes de iniciar otra. No confundirlo con otro proyecto que esté usando 5173.

## Verificaciones

```powershell
npm run build
npm run lint
node --test tests/accesorios.test.mjs tests/recibos.test.mjs tests/usuarios.test.mjs
```

Las pruebas actuales verifican reglas y contratos con respuestas simuladas; no sustituyen las pruebas de navegador contra la API. Los resultados y limitaciones de la última revisión están en el documento de estado.

## Organización

- `src/features`: pantallas y servicios por funcionalidad.
- `src/components/common`: componentes compartidos, incluido el catálogo genérico.
- `src/routes`, `src/context`, `src/services`: navegación, sesión e integración HTTP.
- `src/types`: contratos compartidos de datos.
- `tests`: pruebas automatizadas actuales.
- `docs`: estado funcional y pendientes.

Existen archivos de Docker y Nginx para compilar y servir la aplicación. Su configuración de API, HTTPS y CORS debe verificarse para cada entorno antes de publicar.
