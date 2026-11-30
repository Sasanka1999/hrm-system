package com.acme.hrm.security.dto;

public record MenuPermission(
        boolean view,
        boolean add,
        boolean update,
        boolean delete
) {}