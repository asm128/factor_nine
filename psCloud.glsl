#if defined(LLC_WEB_PRESENTATION)
precision highp float;
// GSolarSystem/clouds.fx: PointLightPS with its configured white diffuse,
// black ambient/specular Sun and (1, .001, .001) attenuation.
void main() {
    vec3 normalW = normalize(worldNormal);
    vec3 lightVecW = normalize(LightPosition.xyz - worldPosition);
    vec3 specular = lightCalcSpecular(Specular, vec4(0.0, 0.0, 0.0, 1.0), CameraPositionAndAngle.xyz, EmissionaAndSpecularPower.w, worldPosition, normalW, lightVecW).rgb;
    vec3 diffuse = lightCalcDiffuse(Diffuse, normalW, lightVecW).rgb;
    vec3 ambient = lightCalcAmbient(Ambient, vec4(0.0, 0.0, 0.0, 1.0)).rgb;
    vec4 texColor = texture(texDiffuse, worldUV);
    vec4 texAlpha = texture(texAuxiliary, worldUV);
    float attenuation = lightCalcAttenuation(vec3(1.0, .001, .001), LightPosition.xyz, worldPosition);
    vec3 diffuseatt = diffuse / attenuation;
    vec3 specularatt = specular / attenuation;
    fragmentColor = vec4((ambient + diffuseatt) * texColor.rgb + specularatt, 1.0 - texAlpha.r);
}
#else
vec4 shaderMain(PixelShaderInput inPS) {
	vec4 cloudColor = texture(texDiffuse, inPS.world.uv);
	vec4 cloudMask = texture(texAuxiliary, inPS.world.uv);
	vec3 lightDelta = LightPosition.xyz - inPS.world.position;
	float lightDistance = length(lightDelta);
	float diffuseFactor = max(0.0, dot(normalize(inPS.world.normal), normalize(lightDelta)));
	float attenuation = 1.0 + .001 * lightDistance + .001 * lightDistance * lightDistance;
	vec4 finalColor = cloudColor * (vec4(.05, .05, .07, 1.0) + diffuseFactor / attenuation);
	finalColor.a = (1.0 - cloudMask.r) * Diffuse.a;
	return saturate(finalColor);
}

void main() {
	PixelShaderInput inPS;
	inPS.position = gl_FragCoord;
	inPS.world = VertexShaderInput(worldPosition, worldNormal, worldUV);
	fragmentColor = shaderMain(inPS);
}

#endif
