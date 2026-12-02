package com.clinichub.clinichub.infra.exception;

public class SmsGatewayException extends RuntimeException {
    public SmsGatewayException(String message) {
        super(message);
    }
}
