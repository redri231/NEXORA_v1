
/**
 * NEXORA - Programador central de tareas automáticas.
 *
 * Ejecuta tareas de gestión del sistema.
 * Los respaldos y restauraciones PostgreSQL se administran
 * mediante scripts PowerShell locales.
 *
 * Zona horaria: America/Lima
 */

const cron = require("node-cron");
const logger = require("../config/logger");

const TZ = "America/Lima";

const tareas = new Map();
let inicializado = false;

// Registrar y ejecutar una tarea programada.
function programar(nombre, expresion, tarea) {

    if (!cron.validate(expresion)) {
        throw new Error(
            `Expresión cron inválida para ${nombre}: ${expresion}`
        );
    }

    if (tareas.has(nombre)) {
        throw new Error(`La tarea ${nombre} ya está registrada`);
    }

    let ejecutando = false;

    const job = cron.schedule(
        expresion,
        async () => {

            if (ejecutando) {
                logger.warn(
                    { job: nombre },
                    "Ejecución omitida: la tarea anterior continúa ejecutándose"
                );
                return;
            }

            ejecutando = true;

            const inicio = Date.now();

            logger.info(
                { job: nombre },
                "Iniciando ejecución del job"
            );

            try {

                const resultado = await tarea();

                logger.info(
                    {
                        job: nombre,
                        resultado,
                        duracionMs: Date.now() - inicio
                    },
                    "Job ejecutado correctamente"
                );

            } catch (error) {

                logger.error(
                    {
                        job: nombre,
                        err: error,
                        duracionMs: Date.now() - inicio
                    },
                    "Error al ejecutar el job"
                );

            } finally {
                ejecutando = false;
            }
        },
        {
            timezone: TZ
        }
    );

    tareas.set(nombre, job);

    logger.info(
        {
            job: nombre,
            cron: expresion,
            timezone: TZ
        },
        "Job programado correctamente"
    );
}

// Inicializar todos los jobs.
function iniciarJobs() {

    if (inicializado) {
        logger.warn("Los jobs de NEXORA ya fueron inicializados");
        return;
    }

    try {

        // 1. Vencimiento de cotizaciones.
        programar(
            "vencimientoCotizaciones",
            "0 * * * *",
            () => require("../services/cotizaciones.service")
                .marcarVencidas()
        );

        // 2. Vencimiento de pagos.
        programar(
            "vencimientoPagos",
            "5 * * * *",
            () => require("../services/pagos.service")
                .marcarVencidos()
        );

        // 3. Finalización de campañas.
        programar(
            "finalizacionCampanias",
            "10 * * * *",
            () => require("../services/campanias.service")
                .finalizarVencidas()
        );

        // 4. Actualización de proyectos atrasados.
        programar(
            "proyectosAtrasados",
            "15 * * * *",
            () => require("../services/proyectos.service")
                .marcarAtrasados()
        );

        inicializado = true;

        logger.info(
            {
                cantidad: tareas.size,
                jobs: Array.from(tareas.keys())
            },
            "Todos los jobs de NEXORA fueron inicializados"
        );

    } catch (error) {

        logger.error(
            { err: error },
            "Error al inicializar los jobs de NEXORA"
        );

        detenerJobs();

        throw error;
    }
}

// Detener todos los jobs.
function detenerJobs() {

    for (const job of tareas.values()) {
        job.stop();
        job.destroy();
    }

    tareas.clear();
    inicializado = false;

    logger.info("Todos los jobs de NEXORA fueron detenidos");
}

module.exports = {
    iniciarJobs,
    detenerJobs,
    programar
};
