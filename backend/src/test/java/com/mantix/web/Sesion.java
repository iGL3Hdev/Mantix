package com.mantix.web;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.anonymous;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.mantix.service.UsuarioAutenticado;

final class Sesion {

	private Sesion() {
	}

	/** Hace la petición como si el usuario con ese id hubiera iniciado sesión. */
	static RequestPostProcessor como(Long id) {
		return user(new UsuarioAutenticado(id, "test" + id + "@mantix.local", "", true,
				AuthorityUtils.NO_AUTHORITIES));
	}

	/** Hace la petición sin sesión iniciada (anula el usuario de @WithMockUser). */
	static RequestPostProcessor sinSesion() {
		return anonymous();
	}
}
