package com.acme.hrm.fleet.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.MediaType;
import org.springframework.web.client.RestClient;

@Configuration
public class OrsConfig {

    @Bean
    public RestClient orsRestClient(OrsProperties props) {
        return RestClient.builder()
                .baseUrl(props.getApiUrl())
                .defaultHeader("Authorization", props.getApiKey())
                .defaultHeader("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                .build();
    }
}