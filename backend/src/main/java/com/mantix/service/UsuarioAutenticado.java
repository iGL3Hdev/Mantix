package com.mantix.service;

import java.util.Collection;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.User;

public class UsuarioAutenticado extends User {

	private final Long id;

	public UsuarioAutenticado(Long id, String email, String passwordHash, boolean activo,
			Collection<? extends GrantedAuthority> permisos) {
		super(email, passwordHash, activo, true, true, true, permisos);
		this.id = id;
	}

	public Long getId() {
		return id;
	}
}
