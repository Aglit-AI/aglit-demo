Shader "Aglit/Orchard Watercolor" {
Properties { _Ink("Pooled pigment",Color)=(0.2,0.3,0.3,1) _Wash("Diluted pigment",Color)=(0.6,0.7,0.5,1) }
SubShader { Tags { "RenderType"="Opaque" } Cull Off
Pass { CGPROGRAM
#pragma vertex vert
#pragma fragment frag
#include "UnityCG.cginc"
float4 _Ink,_Wash;
struct Vertex {float4 vertex:POSITION;float3 normal:NORMAL;};
struct Vary {float4 vertex:SV_POSITION;float3 pos:TEXCOORD0;float3 norm:TEXCOORD1;};
Vary vert(Vertex input){Vary output;output.vertex=UnityObjectToClipPos(input.vertex);output.pos=mul(unity_ObjectToWorld,input.vertex).xyz;output.norm=UnityObjectToWorldNormal(input.normal);return output;}
float grain(float2 p){return frac(sin(dot(p,float2(127.1,311.7)))*43758.5453);}
float washNoise(float2 p){float2 i=floor(p),u=frac(p);u=u*u*(3.-2.*u);return lerp(lerp(grain(i),grain(i+float2(1,0)),u.x),lerp(grain(i+float2(0,1)),grain(i+1.),u.x),u.y);}
float4 frag(Vary input):SV_Target {float2 uv=input.pos.xz+float2(.35,.83)*input.pos.y;float wet=.62*washNoise(uv*1.05+.32*washNoise(uv*5.5))+.24*washNoise(uv*3.7)+.14*washNoise(uv*14);float bloom=smoothstep(.39,.47,wet)*(1-smoothstep(.49,.58,wet));float edge=1-smoothstep(.008,.04,abs(wet-.415));float3 pigment=lerp(_Ink.rgb,_Wash.rgb,smoothstep(.20,.78,wet));float light=.76+.24*max(0,dot(normalize(input.norm),normalize(float3(-.4,.7,-.6))));float3 col=lerp(pigment*light,float3(.99,.92,.78),.066+.17*bloom+.085*smoothstep(.58,.77,wet)+.04*washNoise(uv*110));col*=1-.10*edge;
#ifdef UNITY_COLORSPACE_GAMMA
col=LinearToGammaSpace(col);
#endif
return float4(col,1);}
ENDCG }
} }
