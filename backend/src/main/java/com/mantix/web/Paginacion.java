package com.mantix.web;

import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

// Convierte los parámetros page, size y sort de un listado en un Pageable, o devuelve 400.
// "permitidos" traduce el nombre que ve el cliente al campo de la entidad: así nadie ordena por lo que no debe.
final class Paginacion {

	static final String TAMANO_POR_DEFECTO = "20";
	static final int TAMANO_MAXIMO = 100;

	private Paginacion() {
	}

	static Pageable de(int page, int size, String sort, Map<String, String> permitidos, Sort porDefecto) {
		if (page < 0) {
			throw invalido("La página no puede ser negativa.");
		}
		if (size < 1 || size > TAMANO_MAXIMO) {
			throw invalido("El tamaño debe estar entre 1 y " + TAMANO_MAXIMO + ".");
		}
		return PageRequest.of(page, size, sort == null ? porDefecto : ordenacion(sort, permitidos));
	}

	private static Sort ordenacion(String sort, Map<String, String> permitidos) {
		String[] partes = sort.split(",", -1);
		String campo = permitidos.get(partes[0].trim());
		if (campo == null || partes.length > 2) {
			throw invalido("No se puede ordenar por «" + sort + "». Campos permitidos: " + permitidos.keySet() + ".");
		}
		String sentido = partes.length == 2 ? partes[1].trim().toLowerCase() : "asc";
		if (!sentido.equals("asc") && !sentido.equals("desc")) {
			throw invalido("El sentido del orden debe ser asc o desc.");
		}
		// El id desempata, para que dos elementos iguales no cambien de página entre peticiones.
		return Sort.by(sentido.equals("asc") ? Sort.Direction.ASC : Sort.Direction.DESC, campo).and(Sort.by("id"));
	}

	private static ResponseStatusException invalido(String motivo) {
		return new ResponseStatusException(HttpStatus.BAD_REQUEST, motivo);
	}
}
