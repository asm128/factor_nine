layout(location=0) in highp vec3 position;
layout(location=1) in highp vec3 normal;
layout(location=2) in highp vec2 uv;
layout(location=3) in vec3 instancePosition;
uniform int ProjectileInstances;
out highp vec3 worldPosition;
out highp vec3 worldNormal;
out highp vec2 worldUV;
void main() {
	vec3 vertexPosition=position;
	if(ProjectileInstances != 0) vertexPosition += instancePosition / Model[0][0];
	vec4 outputPosition = vec4(vertexPosition, 1.0) * MVP;
	worldPosition = (vec4(vertexPosition, 1.0) * Model).xyz;
	worldNormal = (vec4(normal, 0.0) * ModelInverseTranspose).xyz;
#if defined(LLC_GSOLARSYSTEM_VERTEX)
	worldNormal = normalize(worldNormal);
#endif
	worldUV = uv;
	gl_Position = vec4(outputPosition.xy, 2.0 * outputPosition.z - outputPosition.w, outputPosition.w);
}
