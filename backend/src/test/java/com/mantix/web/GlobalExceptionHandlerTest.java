package com.mantix.web;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mantix.domain.Prioridad;
import com.mantix.service.PermisoDenegadoException;
import com.mantix.service.RecursoNoEncontradoException;
import com.mantix.service.ReglaNegocioException;
import com.mantix.service.UsuarioNoIdentificadoException;

// Prueba el manejador de errores solo, sin base de datos: un controlador de prueba lanza cada error
// y se comprueba la respuesta que construye GlobalExceptionHandler.
@WebMvcTest(GlobalExceptionHandlerTest.ControladorDePrueba.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({ GlobalExceptionHandler.class, GlobalExceptionHandlerTest.ControladorDePrueba.class })
class GlobalExceptionHandlerTest {

	@RestController
	@RequestMapping("/prueba")
	static class ControladorDePrueba {

		@GetMapping("/regla")
		void regla() {
			throw new ReglaNegocioException("RN-20", "La incidencia 5 ya tiene una orden sin cerrar.");
		}

		@GetMapping("/permiso")
		void permiso() {
			throw new PermisoDenegadoException("RN-05", "Esta acción está reservada al responsable.");
		}

		@GetMapping("/no-encontrado")
		void noEncontrado() {
			throw new RecursoNoEncontradoException("El equipo 9 no existe.");
		}

		@GetMapping("/sin-usuario")
		void sinUsuario() {
			throw new UsuarioNoIdentificadoException("Falta indicar el usuario que hace la acción.");
		}

		@GetMapping("/inesperado")
		void inesperado() {
			throw new IllegalStateException("clave de la base de datos: secreto");
		}

				@GetMapping("/numero/{id}")
		void numero(@PathVariable Long id) {
		}

		@GetMapping("/consulta")
		void consulta(@RequestParam(required = false) Integer page,
				@RequestParam(required = false) Prioridad prioridad) {
		}

		@GetMapping("/cabecera")
		void cabecera(@RequestHeader("X-Usuario-Id") Long usuarioId) {
		}

		record Cuerpo(String nombre, Long ubicacionId, Prioridad prioridad) {
		}

		@PostMapping("/cuerpo")
		void cuerpo(@RequestBody Cuerpo cuerpo) {
		}
	}

	@Autowired
	private MockMvc mvc;

	@Test
	void unaReglaDeNegocioIncumplidaDevuelve409ConSuCodigo() throws Exception {
		mvc.perform(get("/prueba/regla"))
				.andExpect(status().isConflict())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.title").value("Regla de negocio incumplida"))
				.andExpect(jsonPath("$.detail").value("La incidencia 5 ya tiene una orden sin cerrar."))
				.andExpect(jsonPath("$.codigo").value("RN-20"))
				.andExpect(jsonPath("$.instance").value("/prueba/regla"));
	}

	@Test
	void unPermisoDenegadoDevuelve403ConSuCodigo() throws Exception {
		mvc.perform(get("/prueba/permiso"))
				.andExpect(status().isForbidden())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("RN-05"))
				.andExpect(jsonPath("$.detail").value("Esta acción está reservada al responsable."));
	}

	@Test
	void unRecursoQueNoExisteDevuelve404() throws Exception {
		mvc.perform(get("/prueba/no-encontrado"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("NO_ENCONTRADO"))
				.andExpect(jsonPath("$.detail").value("El equipo 9 no existe."));
	}

	@Test
	void unUsuarioSinIdentificarDevuelve401() throws Exception {
		mvc.perform(get("/prueba/sin-usuario"))
				.andExpect(status().isUnauthorized())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("USUARIO_NO_IDENTIFICADO"));
	}

	@Test
	void unErrorInesperadoDevuelve500SinContarElDetalle() throws Exception {
		mvc.perform(get("/prueba/inesperado"))
				.andExpect(status().isInternalServerError())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("ERROR_INTERNO"))
				.andExpect(content().string(not(containsString("secreto"))));
	}

	@Test
	void unaRutaQueNoExisteDevuelve404ConCodigo() throws Exception {
		mvc.perform(get("/prueba/no-existe"))
				.andExpect(status().isNotFound())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("NO_ENCONTRADO"));
	}

	@Test
	void unMetodoNoPermitidoDevuelve405ConCodigo() throws Exception {
		mvc.perform(post("/prueba/regla"))
				.andExpect(status().isMethodNotAllowed())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("METODO_NO_PERMITIDO"));
	}

		@Test
	void unIdDeRutaQueNoEsUnNumeroDevuelve400ConElCampo() throws Exception {
		mvc.perform(get("/prueba/numero/abc"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("VALIDACION"))
				.andExpect(jsonPath("$.detail").value("Hay datos que no son válidos."))
				.andExpect(jsonPath("$.errores", hasSize(1)))
				.andExpect(jsonPath("$.errores[0].campo").value("id"))
				.andExpect(jsonPath("$.errores[0].mensaje").value("Debe ser un número."));
	}

	@Test
	void unParametroDeConsultaQueNoEsUnNumeroDevuelve400ConElCampo() throws Exception {
		mvc.perform(get("/prueba/consulta").param("page", "abc"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"))
				.andExpect(jsonPath("$.errores[0].campo").value("page"))
				.andExpect(jsonPath("$.errores[0].mensaje").value("Debe ser un número."));
	}

	@Test
	void unValorQueNoEstaEnElEnumDevuelve400ConLosValoresAdmitidos() throws Exception {
		mvc.perform(get("/prueba/consulta").param("prioridad", "URGENTE"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"))
				.andExpect(jsonPath("$.errores[0].campo").value("prioridad"))
				.andExpect(jsonPath("$.errores[0].mensaje")
						.value("Valor no válido. Valores admitidos: BAJA, MEDIA, ALTA, CRITICA."));
	}

	@Test
	void unaCabeceraQueNoEsUnNumeroDevuelve400ConElNombreDeLaCabecera() throws Exception {
		mvc.perform(get("/prueba/cabecera").header("X-Usuario-Id", "abc"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"))
				.andExpect(jsonPath("$.errores[0].campo").value("X-Usuario-Id"))
				.andExpect(jsonPath("$.errores[0].mensaje").value("Debe ser un número."));
	}

	@Test
	void elErrorDeTipoNoCuentaDetallesInternosDelFramework() throws Exception {
		mvc.perform(get("/prueba/numero/abc"))
				.andExpect(jsonPath("$.detail", not(containsString("Failed to convert"))));
	}

		@Test
	void unJsonMalFormadoDevuelve400SinListaDeCampos() throws Exception {
		mvc.perform(post("/prueba/cuerpo").contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.codigo").value("VALIDACION"))
				.andExpect(jsonPath("$.detail").value("El cuerpo de la petición no es un JSON válido."))
				.andExpect(jsonPath("$.errores").doesNotExist());
	}

	@Test
	void unCuerpoVacioDevuelve400ConElMismoMensaje() throws Exception {
		mvc.perform(post("/prueba/cuerpo").contentType(MediaType.APPLICATION_JSON))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"))
				.andExpect(jsonPath("$.detail").value("El cuerpo de la petición no es un JSON válido."));
	}

	@Test
	void unCampoNumericoConTextoDevuelve400ConElCampo() throws Exception {
		mvc.perform(post("/prueba/cuerpo").contentType(MediaType.APPLICATION_JSON)
				.content("{\"ubicacionId\":\"abc\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.codigo").value("VALIDACION"))
				.andExpect(jsonPath("$.detail").value("Hay datos que no son válidos."))
				.andExpect(jsonPath("$.errores", hasSize(1)))
				.andExpect(jsonPath("$.errores[0].campo").value("ubicacionId"))
				.andExpect(jsonPath("$.errores[0].mensaje").value("Debe ser un número."));
	}

	@Test
	void unValorDeEnumDesconocidoDevuelve400ConLosValoresAdmitidos() throws Exception {
		mvc.perform(post("/prueba/cuerpo").contentType(MediaType.APPLICATION_JSON)
				.content("{\"prioridad\":\"URGENTE\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errores[0].campo").value("prioridad"))
				.andExpect(jsonPath("$.errores[0].mensaje")
						.value("Valor no válido. Valores admitidos: BAJA, MEDIA, ALTA, CRITICA."));
	}

	@Test
	void losErroresDeCuerpoNoCuentanDetallesInternosDelFramework() throws Exception {
		mvc.perform(post("/prueba/cuerpo").contentType(MediaType.APPLICATION_JSON).content("{\"nombre\":"))
				.andExpect(jsonPath("$.detail", not(containsString("Failed to read"))));
	}

		@Test
	void unaRutaQueNoExisteDiceQueLaRutaNoExisteSinContarDetallesInternos() throws Exception {
		mvc.perform(get("/prueba/no-existe"))
				.andExpect(jsonPath("$.detail").value("La ruta no existe."))
				.andExpect(content().string(not(containsString("static resource"))));
	}

	@Test
	void unMetodoNoPermitidoDiceQueNoEstaPermitidoEnEsaRuta() throws Exception {
		mvc.perform(post("/prueba/regla"))
				.andExpect(jsonPath("$.detail").value("Método no permitido en esta ruta."))
				.andExpect(content().string(not(containsString("is not supported"))));
	}

	@Test
	void unCuerpoQueNoEsJsonDevuelve415ConSuPropioCodigo() throws Exception {
		mvc.perform(post("/prueba/cuerpo").contentType(MediaType.TEXT_PLAIN).content("hola"))
				.andExpect(status().isUnsupportedMediaType())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(415))
				.andExpect(jsonPath("$.codigo").value("TIPO_NO_SOPORTADO"))
				.andExpect(jsonPath("$.detail").value("El cuerpo debe enviarse como application/json."));
	}

	@Test
	void elErrorDeTipoDeContenidoNoCuentaDetallesInternosDelFramework() throws Exception {
		mvc.perform(post("/prueba/cuerpo").contentType(MediaType.TEXT_PLAIN).content("hola"))
				.andExpect(content().string(not(containsString("is not supported"))));
	}

}
