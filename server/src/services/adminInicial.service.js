const logger = require("../config/logger");

const usuariosService = require("./usuarios.service");

// Lee primero los nombres documentados (INITIAL_ADMIN_*) y, por compatibilidad,
// los nombres antiguos (ADMIN_INITIAL_*).
function leerVariable(nombre) {
    return process.env[`INITIAL_ADMIN_${nombre}`] ?? process.env[`ADMIN_INITIAL_${nombre}`];
}

async function crearAdminInicial() {
    try {
        const usuarios = await usuariosService.obtenerTodos();

        if (usuarios.length > 0) {
            logger.info("Ya existen usuarios. No se crea el administrador.");
            return;
        }

        const password = leerVariable("PASSWORD");

        if (!password) {
            // No se detiene el servidor: la cuenta inicial también puede
            // crearse con `npm run crear-admin-inicial`.
            logger.warn(
                "No hay usuarios y falta INITIAL_ADMIN_PASSWORD en .env; no se creó el administrador inicial."
            );
            return;
        }

        const idRol = Number(leerVariable("ROLE_ID"));

        if (!Number.isInteger(idRol) || idRol <= 0) {
            throw new Error(
                "Configura INITIAL_ADMIN_ROLE_ID con el id del rol Administrador en el archivo .env"
            );
        }

        await usuariosService.crear({
            nombres: leerVariable("NOMBRES") || "Administrador",
            apellidos: leerVariable("APELLIDOS") || "Sistema",
            email: leerVariable("EMAIL") || "admin@empresa.com",
            username: leerVariable("USERNAME") || "admin",
            password: password,
            cargo: leerVariable("CARGO") || "Administrador",
            area: leerVariable("AREA") || "Sistemas",
            estado: "Activo",
            id_rol: idRol
        });

        logger.info("Administrador inicial creado correctamente.");

    } catch (error) {
        logger.error({ err: error }, "Error al crear el administrador inicial:");
        throw error;
    }
}

module.exports = { crearAdminInicial };
