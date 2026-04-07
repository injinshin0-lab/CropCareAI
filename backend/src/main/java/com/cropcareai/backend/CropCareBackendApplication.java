package com.cropcareai.backend;

import org.mybatis.spring.annotation.MapperScan;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@MapperScan(basePackages = "com.cropcareai.backend")
@SpringBootApplication
public class CropCareBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(CropCareBackendApplication.class, args);
    }
}

