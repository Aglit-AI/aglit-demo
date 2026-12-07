using UnityEditor;
using UnityEditor.SceneManagement;

namespace Aglit.World.Editor
{
    public static class OrchardLauncher
    {
        public static void Play()
        {
            EditorSceneManager.OpenScene("Assets/AglitWorld/Canal Orchard.unity");
            EditorApplication.EnterPlaymode();
        }
    }
}
