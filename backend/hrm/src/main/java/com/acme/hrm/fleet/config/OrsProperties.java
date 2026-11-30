package com.acme.hrm.fleet.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "ors")
@Getter
@Setter
public class OrsProperties {
    private String apiKey;
    private String apiUrl = "https://api.heigit.org";
}