jest.mock("../../src/services/usuarios.service", () => ({
    obtenerTodos: jest.fn(),
    crear: jest.fn(),
}));
jest.mock("../../src/config/logger", () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));

const service = require("../../src/services/adminInicial.service");
const usuariosService = require("../../src/services/usuarios.service");
const logger = require("../../src/config/logger");

describe("adminInicialService", () => {
    const campos = ["PASSWORD", "EMAIL", "USERNAME", "ROLE_ID", "NOMBRES", "APELLIDOS", "CARGO", "AREA"];
    const claves = campos.flatMap((campo) => [`INITIAL_ADMIN_${campo}`, `ADMIN_INITIAL_${campo}`]);
    const envAntes = Object.fromEntries(claves.map((key) => [key, process.env[key]]));

    beforeEach(() => {
        jest.clearAllMocks();
        claves.forEach((key) => delete process.env[key]);
    });

    afterAll(() => {
        claves.forEach((key) => {
            if (envAntes[key] === undefined) delete process.env[key];
            else process.env[key] = envAntes[key];
        });
    });

    test("no crea otra cuenta cuando ya existen usuarios", async () => {
        usuariosService.obtenerTodos.mockResolvedValue([{ id_usuario: 1 }]);

        await expect(service.crearAdminInicial()).resolves.toBeUndefined();
        expect(usuariosService.crear).not.toHaveBeenCalled();
    });

    test("advierte y no detiene el arranque si no hay contraseña configurada", async () => {
        usuariosService.obtenerTodos.mockResolvedValue([]);

        await expect(service.crearAdminInicial()).resolves.toBeUndefined();
        expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("INITIAL_ADMIN_PASSWORD"));
        expect(usuariosService.crear).not.toHaveBeenCalled();
    });

    test("usa las variables documentadas INITIAL_ADMIN_*", async () => {
        usuariosService.obtenerTodos.mockResolvedValue([]);
        process.env.INITIAL_ADMIN_PASSWORD = "clave-segura";
        process.env.INITIAL_ADMIN_USERNAME = "jefe";
        process.env.INITIAL_ADMIN_EMAIL = "jefe@nexora.local";
        process.env.INITIAL_ADMIN_ROLE_ID = "1";

        await service.crearAdminInicial();

        expect(usuariosService.crear).toHaveBeenCalledWith(expect.objectContaining({
            username: "jefe",
            email: "jefe@nexora.local",
            password: "clave-segura",
            id_rol: 1,
        }));
    });

    test("acepta los nombres antiguos ADMIN_INITIAL_* por compatibilidad", async () => {
        usuariosService.obtenerTodos.mockResolvedValue([]);
        process.env.ADMIN_INITIAL_PASSWORD = "clave-antigua";
        process.env.ADMIN_INITIAL_ROLE_ID = "2";

        await service.crearAdminInicial();

        expect(usuariosService.crear).toHaveBeenCalledWith(expect.objectContaining({
            password: "clave-antigua",
            id_rol: 2,
        }));
    });

    test("falla con un mensaje claro si falta el id del rol", async () => {
        usuariosService.obtenerTodos.mockResolvedValue([]);
        process.env.INITIAL_ADMIN_PASSWORD = "clave-segura";

        await expect(service.crearAdminInicial()).rejects.toThrow("INITIAL_ADMIN_ROLE_ID");
        expect(usuariosService.crear).not.toHaveBeenCalled();
    });
});
