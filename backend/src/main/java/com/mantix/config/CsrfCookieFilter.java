package com.mantix.config;

import java.io.IOException;

import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

// Spring solo crea la cookie XSRF-TOKEN cuando alguien lee el token. Este filtro lo lee en cada
// petición para que el navegador reciba siempre la cookie y el frontend pueda devolverla en la
// cabecera X-XSRF-TOKEN al escribir.
public class CsrfCookieFilter extends OncePerRequestFilter {

	@Override
	protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta, FilterChain cadena)
			throws ServletException, IOException {
		CsrfToken token = (CsrfToken) peticion.getAttribute(CsrfToken.class.getName());
		if (token != null) {
			token.getToken();
		}
		cadena.doFilter(peticion, respuesta);
	}
}
