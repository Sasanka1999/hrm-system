package com.acme.hrm.common.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // /uploads/ URL එකට එන request එක local "uploads" folder එකට map කරනවා
        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:uploads/");
    }
}