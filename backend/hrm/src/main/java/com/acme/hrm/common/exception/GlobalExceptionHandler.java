package com.acme.hrm.common.exception;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntimeException(RuntimeException ex) {
        // මේකෙන් අපේ Throw කරන Error message එක හරියටම Frontend එකට JSON එකක් විදිහට යනවා
        return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
    }
}