package com.mantix.web;

import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.mantix.repository.UsuarioRepository;
import com.mantix.service.UsuarioNoIdentificadoException;
import com.mantix.web.dto.LoginRequest;
import com.mantix.web.dto.UsuarioResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthenticationManager autenticador;
	private final UsuarioRepository usuarios;

	public AuthController(AuthenticationManager autenticador, UsuarioRepository usuarios) {
		this.autenticador = autenticador;
		this.usuarios = usuarios;
	}

	@PostMapping("/login")
	public UsuarioResponse login(@Valid @RequestBody LoginRequest datos, HttpServletRequest peticion) {
		Authentication autenticacion;
		try {
			autenticacion = autenticador.authenticate(
					UsernamePasswordAuthenticationToken.unauthenticated(datos.email(), datos.password()));
		} catch (AuthenticationException e) {
			throw new UsuarioNoIdentificadoException("Correo o contraseña incorrectos.");
		}
		SecurityContext contexto = SecurityContextHolder.createEmptyContext();
		contexto.setAuthentication(autenticacion);
		peticion.getSession(true).setAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY, contexto);
		return usuarios.findByEmail(datos.email()).map(UsuarioResponse::de).orElseThrow();
	}

	@GetMapping("/me")
	public UsuarioResponse me(HttpServletRequest peticion) {
		HttpSession sesion = peticion.getSession(false);
		Object contexto = sesion == null ? null
				: sesion.getAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
		if (!(contexto instanceof SecurityContext sc) || sc.getAuthentication() == null) {
			throw new UsuarioNoIdentificadoException("No hay sesión iniciada.");
		}
		return usuarios.findByEmail(sc.getAuthentication().getName()).map(UsuarioResponse::de)
				.orElseThrow(() -> new UsuarioNoIdentificadoException("No hay sesión iniciada."));
	}

	@PostMapping("/logout")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void logout(HttpServletRequest peticion) {
		HttpSession sesion = peticion.getSession(false);
		if (sesion != null) {
			sesion.invalidate();
		}
	}
}
