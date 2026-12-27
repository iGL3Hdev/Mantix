package com.mantix.web;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.mantix.TestcontainersConfiguration;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerTest {

	@Autowired
	private MockMvc mvc;

	private MockHttpSession iniciarSesion(String email, String password) throws Exception {
		return (MockHttpSession) mvc.perform(post("/api/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
				.andExpect(status().isOk())
				.andReturn().getRequest().getSession(false);
	}

	private org.springframework.test.web.servlet.ResultActions login(String email, String password) throws Exception {
		return mvc.perform(post("/api/auth/login")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"));
	}

	@Test
	void loginCorrectoDevuelveElUsuario() throws Exception {
		login("luis@mantix.local", "mantix-dev")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.nombre").value("Luis Gómez"))
				.andExpect(jsonPath("$.perfil").value("RESPONSABLE"))
				.andExpect(jsonPath("$.email").value("luis@mantix.local"));
	}

	@Test
	void passwordErroneaDevuelve401() throws Exception {
		login("luis@mantix.local", "otra")
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.codigo").value("USUARIO_NO_IDENTIFICADO"));
	}

	@Test
	void emailDesconocidoDevuelve401() throws Exception {
		login("nadie@mantix.local", "mantix-dev").andExpect(status().isUnauthorized());
	}

	@Test
	void usuarioInactivoNoPuedeIniciarSesion() throws Exception {
		login("marta@mantix.local", "mantix-dev").andExpect(status().isUnauthorized());
	}

	@Test
	void meSinSesionDevuelve401() throws Exception {
		mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
	}

	@Test
	void meConSesionDevuelveElUsuario() throws Exception {
		MockHttpSession sesion = iniciarSesion("ana@mantix.local", "mantix-dev");

		mvc.perform(get("/api/auth/me").session(sesion))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.nombre").value("Ana Ruiz"))
				.andExpect(jsonPath("$.perfil").value("TECNICO"));
	}

	@Test
	void logoutCierraLaSesion() throws Exception {
		MockHttpSession sesion = iniciarSesion("ana@mantix.local", "mantix-dev");

		mvc.perform(post("/api/auth/logout").session(sesion).with(csrf())).andExpect(status().isNoContent());

		mvc.perform(get("/api/auth/me").session(sesion)).andExpect(status().isUnauthorized());
	}
	@Test
	void unaRutaDeApiSinSesionDevuelve401() throws Exception {
		mvc.perform(get("/api/equipos")).andExpect(status().isUnauthorized());
	}

	@Test
	void unaRutaDeApiConSesionFunciona() throws Exception {
		MockHttpSession sesion = iniciarSesion("ana@mantix.local", "mantix-dev");

		mvc.perform(get("/api/equipos").session(sesion)).andExpect(status().isOk());
	}
	@Test
	void unaEscrituraSinTokenCsrfDevuelve403() throws Exception {
		MockHttpSession sesion = iniciarSesion("ana@mantix.local", "mantix-dev");

		mvc.perform(post("/api/auth/logout").session(sesion)).andExpect(status().isForbidden());
	}

	@Test
	void unaLecturaEntregaLaCookieDelTokenCsrf() throws Exception {
		MockHttpSession sesion = iniciarSesion("ana@mantix.local", "mantix-dev");

		mvc.perform(get("/api/auth/me").session(sesion))
				.andExpect(status().isOk())
				.andExpect(cookie().exists("XSRF-TOKEN"))
				.andExpect(cookie().httpOnly("XSRF-TOKEN", false));
	}
}
