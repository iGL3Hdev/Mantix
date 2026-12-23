package com.mantix.web;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.TypeMismatchException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import com.mantix.service.ErrorDeDominio;
import com.mantix.service.PermisoDenegadoException;
import com.mantix.service.RecursoNoEncontradoException;
import com.mantix.service.ReglaNegocioException;
import com.mantix.service.UsuarioNoIdentificadoException;

import tools.jackson.databind.exc.MismatchedInputException;

@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(ReglaNegocioException.class)
	ProblemDetail reglaIncumplida(ReglaNegocioException ex) {
		return problema(HttpStatus.CONFLICT, "Regla de negocio incumplida", ex);
	}

	@ExceptionHandler(PermisoDenegadoException.class)
	ProblemDetail permisoDenegado(PermisoDenegadoException ex) {
		return problema(HttpStatus.FORBIDDEN, "Acción no permitida", ex);
	}

	@ExceptionHandler(RecursoNoEncontradoException.class)
	ProblemDetail noEncontrado(RecursoNoEncontradoException ex) {
		return problema(HttpStatus.NOT_FOUND, "Recurso no encontrado", ex);
	}

	@ExceptionHandler(UsuarioNoIdentificadoException.class)
	ProblemDetail sinUsuario(UsuarioNoIdentificadoException ex) {
		return problema(HttpStatus.UNAUTHORIZED, "Usuario no identificado", ex);
	}

	// Último recurso: cualquier error que nadie haya previsto. El detalle va al log, nunca a la respuesta.
	@ExceptionHandler(Exception.class)
	ProblemDetail inesperado(Exception ex) {
		log.error("Error no previsto", ex);
		ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.INTERNAL_SERVER_ERROR,
				"Se ha producido un error inesperado.");
		problema.setTitle("Error interno");
		problema.setProperty("codigo", "ERROR_INTERNO");
		return problema;
	}

	// Los errores que Spring ya sabe resolver (ruta inexistente, método no permitido, JSON mal formado…)
	// pasan por aquí: se les añade el campo "codigo" para que todos los errores tengan el mismo formato y,
	// en los que traen un texto técnico en inglés, se cambia por uno propio.
	@Override
	protected ResponseEntity<Object> handleExceptionInternal(Exception ex, Object body, HttpHeaders headers,
			HttpStatusCode statusCode, WebRequest request) {
		ResponseEntity<Object> respuesta = super.handleExceptionInternal(ex, body, headers, statusCode, request);
		if (respuesta != null && respuesta.getBody() instanceof ProblemDetail problema) {
			String texto = textoPropio(ex);
			if (texto != null) {
				problema.setDetail(texto);
			}
			if (problema.getProperties() == null || !problema.getProperties().containsKey("codigo")) {
				problema.setProperty("codigo", codigoDe(statusCode));
			}
		}
		return respuesta;
	}

	private static String textoPropio(Exception ex) {
		if (ex instanceof NoResourceFoundException) {
			return "La ruta no existe.";
		}
		if (ex instanceof HttpRequestMethodNotSupportedException) {
			return "Método no permitido en esta ruta.";
		}
		if (ex instanceof HttpMediaTypeNotSupportedException) {
			return "El cuerpo debe enviarse como application/json.";
		}
		return null;
	}

	// Un cuerpo que incumple las anotaciones de validación (@NotBlank, @Size…): 400 con la lista de campos erróneos.
	@Override
	protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex,
			HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
		List<ErrorDeCampo> errores = ex.getBindingResult().getFieldErrors().stream()
				.map(e -> new ErrorDeCampo(e.getField(), e.getDefaultMessage())).toList();
		return handleExceptionInternal(ex, validacion(errores), headers, statusCode, request);
	}

	// Un parámetro de ruta, de consulta o una cabecera con un tipo que no se puede convertir (un id que no
	// es número, un enum con un valor desconocido…): 400 con el nombre del parámetro y el motivo.
	@Override
	protected ResponseEntity<Object> handleTypeMismatch(TypeMismatchException ex, HttpHeaders headers,
			HttpStatusCode statusCode, WebRequest request) {
		String campo = ex instanceof MethodArgumentTypeMismatchException m ? m.getName() : ex.getPropertyName();
		List<ErrorDeCampo> errores = List.of(new ErrorDeCampo(campo, motivoDeTipo(ex.getRequiredType())));
		return handleExceptionInternal(ex, validacion(errores), headers, statusCode, request);
	}

	private static ProblemDetail validacion(List<ErrorDeCampo> errores) {
		ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
				"Hay datos que no son válidos.");
		problema.setTitle("Datos no válidos");
		problema.setProperty("codigo", "VALIDACION");
		problema.setProperty("errores", errores);
		return problema;
	}

	// Un cuerpo que no se puede leer. Si el fallo es un campo con un tipo o un valor erróneo, se dice cuál;
	// si el JSON está roto o vacío, solo se avisa de que no es válido.
	@Override
	protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex,
			HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
		if (ex.getCause() instanceof MismatchedInputException m && !m.getPath().isEmpty()) {
			String campo = m.getPath().getLast().getPropertyName();
			if (campo != null) {
				List<ErrorDeCampo> errores = List.of(new ErrorDeCampo(campo, motivoDeTipo(m.getTargetType())));
				return handleExceptionInternal(ex, validacion(errores), headers, statusCode, request);
			}
		}
		ProblemDetail problema = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
				"El cuerpo de la petición no es un JSON válido.");
		problema.setTitle("Datos no válidos");
		problema.setProperty("codigo", "VALIDACION");
		return handleExceptionInternal(ex, problema, headers, statusCode, request);
	}

	private static String motivoDeTipo(Class<?> tipo) {
		if (tipo == null) {
			return "Valor no válido.";
		}
		if (tipo.isEnum()) {
			String valores = Arrays.stream(tipo.getEnumConstants()).map(Object::toString)
					.collect(Collectors.joining(", "));
			return "Valor no válido. Valores admitidos: " + valores + ".";
		}
		boolean esNumero = Number.class.isAssignableFrom(tipo)
				|| (tipo.isPrimitive() && tipo != boolean.class && tipo != char.class);
		return esNumero ? "Debe ser un número." : "Valor no válido.";
	}

	private record ErrorDeCampo(String campo, String mensaje) {
	}


	private static ProblemDetail problema(HttpStatus estado, String titulo, ErrorDeDominio ex) {
		ProblemDetail problema = ProblemDetail.forStatusAndDetail(estado, ex.getMessage());
		problema.setTitle(titulo);
		problema.setProperty("codigo", ex.getCodigo());
		return problema;
	}

	private static String codigoDe(HttpStatusCode estado) {
		return switch (estado.value()) {
		case 400 -> "VALIDACION";
		case 404 -> "NO_ENCONTRADO";
		case 405 -> "METODO_NO_PERMITIDO";
		case 415 -> "TIPO_NO_SOPORTADO";
		default -> "ERROR_PETICION";
		};
	}

}