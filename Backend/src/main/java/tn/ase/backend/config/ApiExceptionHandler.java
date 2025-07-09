// src/main/java/tn/ase/backend/config/ApiExceptionHandler.java
package tn.ase.backend.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import tn.ase.backend.exception.BusinessException;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@RestControllerAdvice
@Order(0)
public class ApiExceptionHandler {

    /* ===== Utils ===== */

    private Map<String, Object> body(HttpStatus status, String message, HttpServletRequest req) {
        Map<String, Object> map = new HashMap<>();
        map.put("timestamp", Instant.now().toString());
        map.put("status", status.value());
        map.put("error", status.getReasonPhrase());
        map.put("message", message);
        map.put("path", req != null ? req.getRequestURI() : null);
        return map;
    }

    private ResponseEntity<Map<String, Object>> respond(HttpStatus status, String message, HttpServletRequest req) {
        return ResponseEntity.status(status).body(body(status, message, req));
    }

    /* ===== 400 Bad Request ===== */

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<Map<String, Object>> handleBusiness(BusinessException ex, HttpServletRequest req) {
        return respond(HttpStatus.BAD_REQUEST, ex.getMessage(), req);
    }

    @ExceptionHandler({
            HttpMessageNotReadableException.class,               // JSON mal formé
            MethodArgumentTypeMismatchException.class,           // mauvais type de param
            MissingServletRequestParameterException.class        // param manquant
    })
    public ResponseEntity<Map<String, Object>> handleParseAndParams(Exception ex, HttpServletRequest req) {
        return respond(HttpStatus.BAD_REQUEST, ex.getMessage(), req);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleBeanValidation(MethodArgumentNotValidException ex, HttpServletRequest req) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .collect(Collectors.joining(", "));
        if (msg.isEmpty()) msg = ex.getMessage();
        return respond(HttpStatus.BAD_REQUEST, msg, req);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<Map<String, Object>> handleConstraintViolation(ConstraintViolationException ex, HttpServletRequest req) {
        String msg = ex.getConstraintViolations().stream()
                .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                .collect(Collectors.joining(", "));
        if (msg.isEmpty()) msg = ex.getMessage();
        return respond(HttpStatus.BAD_REQUEST, msg, req);
    }

    /* ===== 404 Not Found =====
       Pour nos cas métier: visiteur/ressource introuvable → IllegalArgumentException ou NoSuchElementException */
    @ExceptionHandler({ IllegalArgumentException.class, NoSuchElementException.class })
    public ResponseEntity<Map<String, Object>> handleNotFound(RuntimeException ex, HttpServletRequest req) {
        return respond(HttpStatus.NOT_FOUND, ex.getMessage(), req);
    }

    /* ===== 500 Fallback ===== */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleGeneric(Exception ex, HttpServletRequest req) {
        // En prod, tu peux logger ex ici.
        return respond(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage(), req);
    }
}
