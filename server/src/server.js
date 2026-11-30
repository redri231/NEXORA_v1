
require("dotenv").config({ quiet: true });

const logger = require("./config/logger");
const app = require("./app");
const pool = require("./config/database");
const authService = require("./services/auth.service");

const { crearAdminInicial } =
    require("./services/adminInicial.service");

const programador = require("./jobs/programador");

const PORT = process.env.PORT || 3000;

async function iniciarServidor() {
    try {
        authService.validarConfiguracion();

        await pool.query("SELECT NOW()");

        logger.info(
            { database: "postgresql" },
            "Conexión a PostgreSQL funcionando"
        );

        await crearAdminInicial();

        const server = app.listen(PORT, () => {
            logger.info(
                { port: PORT },
                "NEXORA está escuchando"
            );

            programador.iniciarJobs();
        });

        const cerrarServidor = (senal) => {
            logger.info({ senal }, "Cerrando servidor NEXORA");

            programador.detenerJobs();

            server.close(async () => {
                try {
                    await pool.end();

                    logger.info(
                        "Servidor y conexión PostgreSQL cerrados correctamente"
                    );

                    process.exit(0);
                } catch (error) {
                    logger.error(
                        { err: error },
                        "Error al cerrar PostgreSQL"
                    );

                    process.exit(1);
                }
            });
        };

        process.once("SIGTERM", () => cerrarServidor("SIGTERM"));
        process.once("SIGINT", () => cerrarServidor("SIGINT"));

        return server;

    } catch (error) {
        logger.error(
            { err: error },
            "No se pudo iniciar el servidor NEXORA"
        );

        process.exitCode = 1;
    }
}

iniciarServidor();
