#if defined(LLC_WEB_PRESENTATION)
precision highp float;
// GSolarSystem/earth_lit.fx: PointLightPS, white Sun from GGame::InitLights.
void main() {
    vec3 normalW = normalize(worldNormal);
    vec3 lightVecW = normalize(LightPosition.xyz - worldPosition);
    vec3 diffuse = lightCalcDiffuse(Diffuse, normalW, lightVecW).rgb;
    vec4 DayColor = texture(texDiffuse, worldUV);
    vec4 NightColor = texture(texAuxiliary, worldUV);
    DayColor = vec4(diffuse * DayColor.rgb, 1.0);
    float s = min(dot(lightVecW, normalW), 0.0);
    s *= -1.0;
    vec4 finalColor = mix(DayColor, NightColor, s);
    fragmentColor = vec4(finalColor.rgb, 1.0);
}
#else
vec4 shaderMain(PixelShaderInput inPS) {
	vec3 lightVector = normalize(LightPosition.xyz - inPS.world.position);
	float lightFactor = dot(normalize(inPS.world.normal), lightVector);
	vec4 dayTexture = texture(texDiffuse, inPS.world.uv);
	vec4 nightTexture = texture(texAuxiliary, inPS.world.uv);
	vec4 dayColor = dayTexture * max(lightFactor, 0.0);
	vec4 finalColor = mix(dayColor, nightTexture, max(-lightFactor, 0.0));
	finalColor.a = Diffuse.a;
	return saturate(finalColor);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}

#endif
