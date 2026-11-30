
/**
 * Programador central de tareas automáticas de NEXORA.
 * Cada job administra su propio intervalo y control de ejecución.
 */

const logger = require("../config/logger");

const iniciarVencimientoCotizaciones =
    require("./vencimientoCotizaciones.job");

const iniciarFinalizacionCampanias =
    require("./finalizarCampanias.job");

const iniciarActualizacionProyectosAtrasados =
    require("./actualizarProyectosAtrasados.job");

const iniciarVencimientoPagos =
    require("./vencimientoPagos.job");

let inicializado = false;
const temporizadores = [];

function iniciarJobs() {
    if (inicializado) {
        logger.warn("Los jobs de NEXORA ya fueron inicializados");
        return;
    }

    try {
        temporizadores.push(iniciarVencimientoCotizaciones());
        temporizadores.push(iniciarFinalizacionCampanias());
        temporizadores.push(iniciarActualizacionProyectosAtrasados());
        temporizadores.push(iniciarVencimientoPagos());

        inicializado = true;

        logger.info(
            {
                jobs: [
                    "vencimientoCotizaciones",
                    "finalizacionCampanias",
                    "proyectosAtrasados",
                    "vencimientoPagos"
                ],
                cantidad: temporizadores.length
            },
            "Todos los jobs de NEXORA fueron inicializados correctamente"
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

function detenerJobs() {
    for (const temporizador of temporizadores) {
        clearInterval(temporizador);
    }

    temporizadores.length = 0;
    inicializado = false;

    logger.info("Jobs de NEXORA detenidos");
}

module.exports = {
    iniciarJobs,
    detenerJobs
};
