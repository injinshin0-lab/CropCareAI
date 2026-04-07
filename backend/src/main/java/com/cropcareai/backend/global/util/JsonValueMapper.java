package com.cropcareai.backend.global.util;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

@Component
public class JsonValueMapper {

    private final ObjectMapper objectMapper;

    public JsonValueMapper(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public String write(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to serialize value to JSON.", exception);
        }
    }

    public <T> T read(String json, TypeReference<T> typeReference, T defaultValue) {
        if (json == null || json.isBlank()) {
            return defaultValue;
        }

        try {
            return objectMapper.readValue(json, typeReference);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException("Failed to deserialize JSON value.", exception);
        }
    }

    public <T> T tryRead(String json, TypeReference<T> typeReference, T defaultValue) {
        if (json == null || json.isBlank()) {
            return defaultValue;
        }

        try {
            return objectMapper.readValue(json, typeReference);
        } catch (JsonProcessingException exception) {
            return defaultValue;
        }
    }
}
