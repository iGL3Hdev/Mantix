package com.mantix.web;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.anonymous;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.mantix.service.UsuarioAutenticado;

final class Sesion {

	private Sesion() {
	}

	/** Hace la petición como si el usuario con ese id hubiera iniciado sesión (y enviara el token CSRF). */
	static RequestPostProcessor como(Long id) {
		RequestPostProcessor usuario = user(
				new UsuarioAutenticado(id, "test" + id + "@mantix.local", "", true, AuthorityUtils.NO_AUTHORITIES));
		return peticion -> csrf().postProcessRequest(usuario.postProcessRequest(peticion));
	}

	/** Hace la petición sin sesión iniciada (anula el usuario de @WithMockUser), con token CSRF para llegar al 401. */
	static RequestPostProcessor sinSesion() {
		return peticion -> csrf().postProcessRequest(anonymous().postProcessRequest(peticion));
	}
}
