using System;
using System.IO;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace Aglit.World {
public sealed class CanalOrchard : MonoBehaviour {
    static readonly string[] Verse = {
        "In the night I see the stars\nThey who now can see those who’ve long left this world",
        "And us who see their light now faded\nWhat glimpse do you see as light comes to you",
        "Does heaven and earth know thee\nAre shameless gods and woeful demons\nIn your sights",
        "Making mockery of human blight\nAs every pigment of the world\nEtches the void of the universe"
    };
    readonly Dictionary<string, Transform> joints = new Dictionary<string, Transform>();
    readonly Vector3 origin = new Vector3(.75f,1.14f,-.05f);
    readonly Vector3 offset = new Vector3(5.6f,13,-18);
    Transform actor; Camera view; Texture2D sky; float since, fade, walkCycle; bool ready, entered, leaving; int verse; string problem; Vector2 pad;
    Vector3 ReadVector(BinaryReader reader) {return new Vector3(reader.ReadSingle(),reader.ReadSingle(),reader.ReadSingle());}
    Color ReadColor(BinaryReader reader) {Vector3 value=ReadVector(reader);return new Color(value.x,value.y,value.z,1);}
    Transform Child(string label, Transform parent, Vector3 spot) {Transform child=new GameObject(label).transform;child.SetParent(parent,false);child.position=spot;return child;}
    IEnumerator Start() {
        sky=Resources.Load<Texture2D>("OrchardNocturne"); since=Time.unscaledTime;
        view=Child("Orchard camera",transform,offset).gameObject.AddComponent<Camera>();view.orthographic=true;view.orthographicSize=6.2f;view.clearFlags=CameraClearFlags.SolidColor;view.backgroundColor=new Color(.96f,.91f,.79f);view.transform.LookAt(Vector3.zero);
        actor=Child("Lucas",transform,origin);joints["body"]=actor;joints["world"]=transform;
        foreach(string side in new[]{"L","R"}) {float sign=side=="L"?-1:1;joints["leg"+side]=Child("Hip "+side,actor,origin+new Vector3(sign*.13f,.68f,0));joints["arm"+side]=Child("Shoulder "+side,actor,origin+new Vector3(sign*.21f,1.1f,0));}
        var request=Resources.LoadAsync<TextAsset>("OrchardMeshes");yield return request;TextAsset data=request.asset as TextAsset;Shader shader=Resources.Load<Shader>("OrchardPaint");
        if(!data||!shader){problem="The orchard mesh or watercolor shader is missing.";yield break;}
        using(var reader=new BinaryReader(new MemoryStream(data.bytes))) {
            if(new string(reader.ReadChars(4))!="ORC1"){problem="Unrecognized orchard geometry.";yield break;}
            int count=reader.ReadInt32();for(int group=0;group<count;group++){
                string[] label=reader.ReadString().Split(':');var material=new Material(shader);material.name=label[1];material.SetColor("_Ink",ReadColor(reader));material.SetColor("_Wash",ReadColor(reader));
                int num=reader.ReadInt32(),indexCount=reader.ReadInt32();var vertices=new Vector3[num];var normals=new Vector3[num];var triangles=new int[indexCount];Transform parent=joints[label[0]];
                for(int index=0;index<num;index++){vertices[index]=parent.InverseTransformPoint(ReadVector(reader));normals[index]=ReadVector(reader);}
                for(int index=0;index<indexCount;index++)triangles[index]=reader.ReadInt32();
                var mesh=new Mesh();mesh.name=material.name;mesh.indexFormat=IndexFormat.UInt32;mesh.vertices=vertices;mesh.normals=normals;mesh.triangles=triangles;mesh.RecalculateBounds();var part=new GameObject(label[0]+" • "+label[1]);part.transform.SetParent(parent,false);part.AddComponent<MeshFilter>().sharedMesh=mesh;part.AddComponent<MeshRenderer>().sharedMaterial=material;
                if(group%3==0)yield return null;
            }
        }
        ready=true;
    }
    static bool Walkable(Vector3 point) {
        float x=point.x,z=point.z;if(Mathf.Abs(x)>10.5f||z< -11||z>14)return false;
        float bank=1.75f*Mathf.Sin(z*.24f)+.52f*Mathf.Sin(z*.43f+.7f),width=2.15f+.26f*Mathf.Sin(z*.32f);
        if(Mathf.Abs(x-bank)<width+.11f && !(Mathf.Abs(z)<.59f&&Mathf.Abs(x)<3.69f))return false;
        return !(In(x,z,-5.75f,3.8f,3.55f,3.25f)||In(x,z,6,7.4f,3.1f,3)||In(x,z,-6.1f,10.8f,2.95f,2.8f)||In(x,z,4.1f,14.8f,3.7f,3.4f));
    }
    static bool In(float x,float z,float hx,float hz,float w,float d){return Mathf.Abs(x-hx)<w*.5f+.2f&&Mathf.Abs(z-hz)<d*.5f+.2f;}
    void Update() {
        if(!actor||!ready)return;
        if(!entered){if(leaving){fade+=Time.unscaledDeltaTime/.95f;if(fade>=1)entered=true;}else if(Time.unscaledTime-since>4.8f&&verse<Verse.Length-1){verse++;since=Time.unscaledTime;}}
        Vector2 axes=entered?pad:Vector2.zero;
#if ENABLE_INPUT_SYSTEM
        var keyboard=Keyboard.current;if(entered&&keyboard!=null){if(keyboard.aKey.isPressed||keyboard.leftArrowKey.isPressed)axes.x--;if(keyboard.dKey.isPressed||keyboard.rightArrowKey.isPressed)axes.x++;if(keyboard.wKey.isPressed||keyboard.upArrowKey.isPressed)axes.y++;if(keyboard.sKey.isPressed||keyboard.downArrowKey.isPressed)axes.y--;}
#elif ENABLE_LEGACY_INPUT_MANAGER
        if(entered){if(Input.GetKey(KeyCode.A)||Input.GetKey(KeyCode.LeftArrow))axes.x--;if(Input.GetKey(KeyCode.D)||Input.GetKey(KeyCode.RightArrow))axes.x++;if(Input.GetKey(KeyCode.W)||Input.GetKey(KeyCode.UpArrow))axes.y++;if(Input.GetKey(KeyCode.S)||Input.GetKey(KeyCode.DownArrow))axes.y--;}
#endif
        Vector3 right=Vector3.ProjectOnPlane(view.transform.right,Vector3.up).normalized,forward=Vector3.ProjectOnPlane(view.transform.forward,Vector3.up).normalized;Vector3 velocity=Vector3.ClampMagnitude(axes.x*right+axes.y*forward,1);Vector3 position=actor.position;Vector3 next=position+velocity*(3.4f*Time.deltaTime);
        if(Walkable(next)){position=next;}else{Vector3 slide=position;slide.x=next.x;if(Walkable(slide))position=slide;slide=position;slide.z=next.z;if(Walkable(slide))position=slide;}
        bool walking=(position-actor.position).sqrMagnitude>0.0000001f;if(walking){actor.rotation=Quaternion.RotateTowards(actor.rotation,Quaternion.LookRotation(-velocity),650*Time.deltaTime);walkCycle+=Time.deltaTime*9;}else walkCycle=0;
        float swing=Mathf.Sin(walkCycle)*27;foreach(string side in new[]{"L","R"}){float sign=side=="L"?-1:1;joints["arm"+side].localRotation=Quaternion.Euler(sign*swing,0,0);joints["leg"+side].localRotation=Quaternion.Euler(-sign*swing,0,0);}
        position.y=Mathf.Abs(position.z)<.83f&&Mathf.Abs(position.x)<3.62f?.55f+.60f*Mathf.Max(0,1-Mathf.Pow(position.x/3.6f,2)):.47f;position.y+=Mathf.Abs(swing)*.0012f;actor.position=position;Vector3 target=position+new Vector3(-.75f,.08f,1.2f);view.transform.position=Vector3.Lerp(view.transform.position,target+offset,1-Mathf.Exp(-Time.deltaTime*6));view.transform.LookAt(view.transform.position-offset);
    }
    void OnGUI() {
        float width=Screen.width,height=Screen.height;Color previous=GUI.color;
        if(!entered){float alpha=1-Mathf.Clamp01(fade);GUI.color=new Color(.07f,.10f,.18f,alpha);GUI.DrawTexture(new Rect(0,0,width,height),Texture2D.whiteTexture);GUI.color=new Color(1,1,1,alpha*.8f);if(sky)GUI.DrawTexture(new Rect(0,0,width,height),sky,ScaleMode.ScaleAndCrop);
            for(int star=0;star<56;star++){float seed=Mathf.Repeat(star*.618f,1),t=Mathf.Clamp01(fade);float size=(2+star%3)*(1+t*9);float x=width*seed+Mathf.Sin(star)*t*55;float y=height*Mathf.Repeat(star*.373f,1)+t*t*height*.15f;GUI.color=Color.Lerp(new Color(1,.95f,.74f,alpha*.8f),new Color(.46f,.78f,.85f,alpha*.55f),t);GUI.DrawTexture(new Rect(x,y,size*(1+t*2),size),Texture2D.whiteTexture);}
            GUI.color=new Color(.06f,.09f,.14f,alpha*.77f);GUI.DrawTexture(new Rect(width*.06f,height*.51f,width*.88f,height*.29f),Texture2D.whiteTexture);GUI.color=new Color(1,.96f,.84f,alpha);var text=new GUIStyle(GUI.skin.label){alignment=TextAnchor.MiddleCenter,wordWrap=true,fontSize=Mathf.Clamp((int)(width*.030f),16,32)};text.normal.textColor=Color.white;
            GUI.Label(new Rect(width*.09f,height*.52f,width*.82f,height*.27f),problem??Verse[verse],text);
            if(!leaving&&ready){if(GUI.Button(new Rect(width*.5f-85,height*.84f,170,44),verse<Verse.Length-1?"Next stanza":"Enter the orchard")){if(verse<Verse.Length-1){verse++;since=Time.unscaledTime;}else leaving=true;}}
        }else{float size=Mathf.Clamp(width*.075f,44,65),x=width-size*3-16,y=height-size*2-16;Vector2 value=Vector2.zero;if(GUI.RepeatButton(new Rect(x+size,y,size,size),"↑"))value.y++;if(GUI.RepeatButton(new Rect(x,y+size,size,size),"←"))value.x--;if(GUI.RepeatButton(new Rect(x+size,y+size,size,size),"↓"))value.y--;if(GUI.RepeatButton(new Rect(x+2*size,y+size,size,size),"→"))value.x++;if(Event.current.type==EventType.Repaint)pad=value;}
        GUI.color=previous;
    }
}
}
