package com.mantix.service;

import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.mantix.domain.Usuario;
import com.mantix.repository.UsuarioRepository;

@Service
public class UsuarioDetailsService implements UserDetailsService {

	private final UsuarioRepository usuarios;

	public UsuarioDetailsService(UsuarioRepository usuarios) {
		this.usuarios = usuarios;
	}

	@Override
	public UserDetails loadUserByUsername(String email) {
		Usuario u = usuarios.findByEmail(email)
				.filter(x -> x.getPasswordHash() != null)
				.orElseThrow(() -> new UsernameNotFoundException("Usuario no encontrado"));
		return User.withUsername(u.getEmail())
				.password(u.getPasswordHash())
				.authorities(AuthorityUtils.createAuthorityList("ROLE_" + u.getPerfil().name()))
				.disabled(!u.isActivo())
				.build();
	}
}
